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
        p=service('orders',['bin/console','app:outbox','--once'],{'AMQP_DSN':'amqp://devschool:devschool-local@127.0.0.1:1/%2f'},check=False);assert p.returncode!=0
        status,access=api.call('GET',f'/api/learning/courses/{course}',token=token);assert status==404,access
        print('PASS paid order survives unavailable broker connection',flush=True)
        service('orders',['bin/console','app:outbox','--once'])
        status,access=api.call('GET',f'/api/learning/courses/{course}',token=token);assert status==404
        print('PASS event waits in durable queue before consumer starts',flush=True)
        for _ in range(100):
            service('learning',['bin/console','app:consume','--once'])
            status,access=api.call('GET',f'/api/learning/courses/{course}',token=token)
            if status==200:break
        assert status==200 and len(access['lessons'])==4,access
        status,d=api.call('POST',f'/api/learning/lessons/{lesson}/complete',{'completed':True},token);assert status==200 and d['completed']
        status,d=api.call('GET',f'/api/learning/courses/{course}',token=token);assert d['lessons'][0]['completed'] is True
        print('PASS consumed event grants lessons; progress persists',flush=True)
        service('orders',['bin/console','app:outbox:replay',oid]);service('orders',['bin/console','app:outbox','--once']);service('learning',['bin/console','app:consume','--once'])
        status,d=api.call('GET','/api/learning/courses',token=token);assert len(d['items'])==1 and int(d['items'][0]['completed_count'])==1,d
        print('PASS duplicate event neither duplicates access nor resets progress',flush=True)
        code=r"""$c=DevSchool\Platform\Broker::connect();$ch=$c->channel();DevSchool\Platform\Broker::topology($ch);[$q,$n,$cons]=$ch->queue_declare('learning.dead',true);echo $n;$ch->close();$c->close();"""
        before=int(php(code).strip())
        php("$c=DevSchool\\Platform\\Broker::connect();$ch=$c->channel();DevSchool\\Platform\\Broker::topology($ch);$ch->basic_publish(new PhpAmqpLib\\Message\\AMQPMessage('{not-json', ['delivery_mode'=>2]),'devschool.events','order.paid');$ch->close();$c->close();")
        service('learning',['bin/console','app:consume','--once']);after=int(php(code).strip());assert after==before+1,(before,after)
        print('PASS poison event routed to learning.dead',flush=True)
        status,d=api.call('POST',f'/api/learning/lessons/{lesson}/complete',{'completed':False},token);assert d['completed'] is False
        print('7/7 messaging checks passed',flush=True)
    finally:
        if not native:subprocess.run(['docker','compose','start','outbox-worker','learning-worker'],cwd=ROOT,check=True)
if __name__=='__main__':main()
