#!/usr/bin/env python3
"""Exercise durable delivery, duplicate handling, progression, and poison-message routing."""
import importlib.util,json,os,subprocess,sys,time,uuid
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
spec=importlib.util.spec_from_file_location('api_acceptance',ROOT/'tests/api/run.py');api=importlib.util.module_from_spec(spec);spec.loader.exec_module(api)
native=bool(os.environ.get('PHP_BIN'))
def service(name,args,extra=None,stdin=None,check=True):
    if native:cmd=[os.environ['PHP_BIN'],*args];cwd=ROOT/'services'/name
    else:
        cmd=['docker','compose','exec','-T']
        for k,v in (extra or {}).items():cmd+=['-e',k+'='+v]
        cmd += [name,'php',*args];cwd=ROOT
    p=subprocess.run(cmd,cwd=cwd,env=os.environ|(extra or {}),input=stdin,text=True,capture_output=True)
    if check and p.returncode:raise AssertionError(p.stdout+p.stderr)
    return p

def php(code):
    boot="<?php require 'vendor/autoload.php'; if(is_file('.env')) (new Symfony\\Component\\Dotenv\\Dotenv())->bootEnv('.env'); $_ENV += getenv(); "
    return service('orders',[],stdin=boot+code).stdout

def main():
    if not native:subprocess.run(['docker','compose','stop','outbox-worker','learning-worker'],cwd=ROOT,check=True)
    try:
        email='events-'+uuid.uuid4().hex+'@example.test';status,u=api.call('POST','/api/auth/register',{'name':'Événements Test','email':email,'password':'EventsTest2026!'});assert status==201,u;token=u['token']
        course=f'{105:032x}';lesson=f'{5001:032x}'
        status,o=api.call('POST','/api/orders',{'courseIds':[course]},token,{'Idempotency-Key':uuid.uuid4().hex});assert status==201,o;oid=o['id']
        status,o=api.call('POST',f'/api/orders/{oid}/pay',{'outcome':'declined'},token);assert o['status']=='declined'
        status,access=api.call('GET',f'/api/learning/courses/{course}',token=token);assert status==404,access
        print('PASS declined payment grants no access',flush=True)
        status,o=api.call('POST',f'/api/orders/{oid}/pay',{'outcome':'success'},token);assert o['status']=='paid'
        p=service('orders',['bin/console','app:outbox','--once'],{'KAFKA_BOOTSTRAP_SERVERS':'127.0.0.1:1'},check=False);assert p.returncode!=0
        status,access=api.call('GET',f'/api/learning/courses/{course}',token=token);assert status==404,access
        print('PASS paid order survives unavailable Kafka connection',flush=True)
        service('orders',['bin/console','app:outbox','--once'])
        status,access=api.call('GET',f'/api/learning/courses/{course}',token=token);assert status==404
        print('PASS event waits in retained Kafka topic before consumer starts',flush=True)
        for _ in range(100):
            service('learning',['bin/console','app:consume','--once'])
            status,access=api.call('GET',f'/api/learning/courses/{course}',token=token)
            if status==200:break
        assert status==200 and len(access['lessons'])==4,access
        status,d=api.call('POST',f'/api/learning/lessons/{lesson}/complete',{'completed':True},token);assert status==200 and d['completed']
        status,d=api.call('GET',f'/api/learning/courses/{course}',token=token);assert d['lessons'][0]['completed'] is True
        print('PASS consumed event grants lessons; progress persists',flush=True)
        service('orders',['bin/console','app:outbox:replay',oid]);service('orders',['bin/console','app:outbox','--once'])
        replay_seen=False
        for _ in range(100):
            result=service('learning',['bin/console','app:consume','--once'])
            if 'Handled order: '+oid in result.stdout:
                replay_seen=True
                break
        assert replay_seen,'Replayed order was not consumed'
        status,d=api.call('GET','/api/learning/courses',token=token);assert len(d['items'])==1 and int(d['items'][0]['completed_count'])==1,d
        print('PASS duplicate event neither duplicates access nor resets progress',flush=True)
        poison = '{invalid-' + uuid.uuid4().hex
        inspect = r"""$c=DevSchool\Platform\Broker::consumer('dead-probe-""" + uuid.uuid4().hex + r"""');$c->assign([new RdKafka\TopicPartition(DevSchool\Platform\Broker::DEAD_TOPIC,0,RD_KAFKA_OFFSET_BEGINNING)]);$count=0;$deadline=microtime(true)+5;while(microtime(true)<$deadline){$m=$c->consume(500);if($m->err===RD_KAFKA_RESP_ERR_NO_ERROR){$d=json_decode($m->payload,true);if(($d['payload']??null)==="""+json.dumps(poison)+r""")$count++;}}$c->close();echo $count;"""
        assert int(php(inspect).strip()) == 0
        php(r"""$p=DevSchool\Platform\Broker::producer();$p->publish(DevSchool\Platform\Broker::ORDERS_TOPIC,""" + json.dumps(poison) + r""",'poison-test');""")
        for _ in range(20):
            service('learning',['bin/console','app:consume','--once'])
            after=int(php(inspect).strip())
            if after:break
        assert after==1,after
        print('PASS poison event published to devschool.learning.dead before offset commit',flush=True)
        status,d=api.call('POST',f'/api/learning/lessons/{lesson}/complete',{'completed':False},token);assert d['completed'] is False
        print('7/7 messaging checks passed',flush=True)
    finally:
        if not native:subprocess.run(['docker','compose','start','outbox-worker','learning-worker'],cwd=ROOT,check=True)
if __name__=='__main__':main()
