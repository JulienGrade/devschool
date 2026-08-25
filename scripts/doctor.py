#!/usr/bin/env python3
import json,subprocess,sys,urllib.request
from pathlib import Path
root=Path(__file__).resolve().parents[1]
errors=[]
for cmd in [['docker','compose','version'],['docker','compose','config','-q'],['docker','compose','ps']]:
 try:
  r=subprocess.run(cmd,cwd=root,check=False);errors.extend([] if r.returncode==0 else [' '.join(cmd)])
 except FileNotFoundError:errors.append('Docker introuvable');break
opener=urllib.request.build_opener(urllib.request.ProxyHandler({}))
for url in ['http://localhost:3000','http://localhost:3001','http://localhost:8080/health','http://localhost:8080/api/courses']:
 try:
  with opener.open(url,timeout=10) as r:print(url,r.status)
 except Exception as e:errors.append(url+': '+str(e))
if errors:print('\n'.join(errors));sys.exit(1)
print('Diagnostic terminé. Les ports testés sont les ports par défaut.')
