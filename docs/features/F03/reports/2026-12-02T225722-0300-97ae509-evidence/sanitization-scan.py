from pathlib import Path
import re,json
root=Path('/tmp/catraca-f03-evidence-97ae509')
issues=[]
for p in root.rglob('*'):
    if not p.is_file(): continue
    text=p.read_text(errors='replace')
    patterns={'full_numeric_card':r'(?<![\d.])\d{16}(?![\d.])','csrf_value':r'name="_csrf" value="[a-f0-9]{64}"','cookie_value':r'catraca_sid=[a-f0-9]{32,}'}
    for name,pattern in patterns.items():
        count=len(re.findall(pattern,text))
        if count: issues.append({'file':str(p.relative_to(root)),'kind':name,'count':count})
(root/'sanitization-check.json').write_text(json.dumps({'issues':issues,'check':'numeric PAN length 16, populated CSRF input, session-cookie value; no values printed'},indent=2))
print(json.dumps({'issues':issues}))
assert not issues

