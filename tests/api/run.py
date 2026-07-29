#!/usr/bin/env python3
"""Black-box acceptance scenarios. Standard library only; target a running seeded stack."""
import json,os,sys,time,uuid,urllib.request,urllib.error
from pathlib import Path
BASE=os.environ.get('API_URL','http://127.0.0.1:8080')
HTTP=urllib.request.build_opener(urllib.request.ProxyHandler({}))
def call(method,path,body=None,token=None,headers=None,raw=None):
    h={'Content-Type':'application/json',**(headers or {})}
    if token:h['Authorization']='Bearer '+token
    data=raw.encode() if raw is not None else json.dumps(body).encode() if body is not None else None
    req=urllib.request.Request(BASE+path,data=data,headers=h,method=method)
    try:r=HTTP.open(req,timeout=20)
    except urllib.error.HTTPError as e:r=e
    with r:
        text=r.read().decode();status=r.status
        try:d=json.loads(text)
        except json.JSONDecodeError:d={'_raw':text}
    time.sleep(.065)  # exercise the public gateway without intentionally triggering rate limiting
    return status,d

def value(data,path):
    for key in path.split('.'):
        data=data[int(key)] if isinstance(data,list) else data[key]
    return data

def expand(v,ctx):
    if isinstance(v,str):
        if v.startswith('{{') and v.endswith('}}') and v.count('{{')==1:return ctx[v[2:-2]]
        for k,x in ctx.items():
            if isinstance(x,(str,int)):v=v.replace('{{'+k+'}}',str(x))
        return v
    if isinstance(v,dict):return {k:expand(x,ctx) for k,x in v.items()}
    if isinstance(v,list):return [expand(x,ctx) for x in v]
    return v

def main():
    shared={f'course{i}':f'{100+i:032x}' for i in range(1,13)}|{'lesson1':f'{1001:032x}','unknown':'f'*32}
    for role in ['student','other']:
        email=f'{role}-{uuid.uuid4().hex}@example.test'
        status,d=call('POST','/api/auth/register',{'name':'Test '+role,'email':email,'password':'TestDevSchool2026!'})
        assert status==201,(status,d)
        shared[role+'_token']=d['token'];shared[role+'_id']=d['user']['id'];shared[role+'_email']=email
    status,d=call('POST','/api/auth/login',{'email':os.environ.get('ADMIN_EMAIL','admin@devschool.local'),'password':os.environ.get('ADMIN_PASSWORD','AdminDevSchool2026!')});assert status==200,(status,d)
    shared['admin_token']=d['token']
    failures=[];paths=sorted((Path(__file__).parent/'cases').glob('*.json'))
    for path in paths:
        case=json.loads(path.read_text());ctx=shared|{'uuid':uuid.uuid4().hex,'new_email':uuid.uuid4().hex+'@example.test'}
        try:
            for raw in case['steps']:
                step=expand(raw,ctx);role=step.get('auth');token=ctx.get(role+'_token') if role else None
                status,data=call(step.get('method','GET'),step['path'],step.get('json'),token,step.get('headers'),step.get('raw'))
                assert status in (step['status'] if isinstance(step['status'],list) else [step['status']]),f"{step['path']}: HTTP {status}, expected {step['status']}: {data}"
                for key,expected in step.get('equals',{}).items():assert value(data,key)==expected,f'{key}: {value(data,key)!r} != {expected!r}'
                for key in step.get('present',[]):value(data,key)
                for key in step.get('absent',[]):
                    try:value(data,key)
                    except (KeyError,IndexError,TypeError):continue
                    raise AssertionError('Unexpected field '+key)
                for key,bounds in step.get('length',{}).items():
                    length=len(value(data,key));assert bounds[0]<=length<=bounds[1],f'{key} length {length} outside {bounds}'
                for key,values in step.get('every',{}).items():
                    for row in value(data,key):
                        for k,v in values.items():assert row[k]==v,(k,row[k],v)
                for name,key in step.get('capture',{}).items():ctx[name]=value(data,key)
            print('PASS '+case['name'],flush=True)
        except Exception as e:failures.append((case['name'],str(e)));print('FAIL '+case['name']+': '+str(e),flush=True)
    print(f'{len(paths)-len(failures)}/{len(paths)} scenarios passed',flush=True)
    return 1 if failures else 0
if __name__=='__main__':sys.exit(main())
