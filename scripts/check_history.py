#!/usr/bin/env python3
"""Verify the delivered, explicitly reconstructed Git history without modifying it."""
import subprocess,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def git(*args):return subprocess.check_output(['git',*args],cwd=root,text=True).strip()
rows=git('log','--reverse','--format=%H|%an|%cn|%aI|%cI|%s').splitlines()
assert len(rows)==300,f'Expected 300 commits, got {len(rows)}'
previous=''
for index,line in enumerate(rows,1):
    sha,author,committer,authored,committed,subject=line.split('|',5)
    assert author==committer=='JulienGrade',(index,author,committer)
    assert authored==committed and authored>=previous,(index,authored,committed)
    assert subject.startswith(f'DS-{index:03} '),(index,subject)
    assert git('diff-tree','--root','--no-commit-id','--name-only','-r',sha),f'Empty commit {index}'
    previous=authored
assert rows[0].split('|')[3].startswith('2026-06-01')
assert rows[-1].split('|')[3].startswith('2026-08-31')
assert not git('status','--porcelain'),'Working tree is not clean'
subprocess.run(['git','fsck','--full'],cwd=root,check=True)
print('300 non-empty commits, author JulienGrade, chronological dates 2026-06-01 to 2026-08-31; Git integrity OK.')
