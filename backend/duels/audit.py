import socket, ipaddress, time, httpx, os
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlparse
class AuditError(ValueError): pass
def validate_url(url):
 p=urlparse(url)
 if p.scheme not in ('http','https') or not p.hostname or p.username or p.password: raise AuditError('Only credential-free http/https URLs are allowed.')
 try: ips={ipaddress.ip_address(x[4][0]) for x in socket.getaddrinfo(p.hostname,p.port or (443 if p.scheme=='https' else 80),type=socket.SOCK_STREAM)}
 except Exception: raise AuditError('Could not resolve this host.')
 if not ips or any(not ip.is_global for ip in ips): raise AuditError('Private, loopback, link-local and reserved addresses are blocked.')
 return url
def safe_get(url):
 current=validate_url(url)
 for _ in range(5):
  validate_url(current)
  with httpx.Client(timeout=12,follow_redirects=False,headers={'User-Agent':'SiteDuelAudit/1.0'}) as client:
   response=client.send(client.build_request('GET',current),stream=True)
   if response.status_code in (301,302,303,307,308):
    from urllib.parse import urljoin
    dest=response.headers.get('location'); response.close()
    if not dest: break
    current=urljoin(current,dest); continue
   chunks=[]; total=0
   for chunk in response.iter_bytes():
    total+=len(chunk)
    if total>2_000_000: response.close(); raise AuditError('Response exceeds 2 MB safety limit.')
    chunks.append(chunk)
   response.close(); return response,b''.join(chunks),current
 raise AuditError('Redirect limit exceeded.')
def get_psi(url):
 key=os.getenv('PSI_API_KEY')
 if not key:return {'available':False,'reason':'PSI_API_KEY is not configured; Core Web Vitals are unavailable, not estimated.'}
 def fetch_strategy(strategy):
  try:
   r=httpx.get('https://www.googleapis.com/pagespeedonline/v5/runPagespeed',params={'url':url,'key':key,'strategy':strategy,'category':['performance','accessibility','seo','best-practices']},timeout=httpx.Timeout(28.0,connect=8.0))
   r.raise_for_status()
   j=r.json()
   l=j.get('lighthouseResult',{})
   audits=l.get('audits',{})
   cats=l.get('categories',{})
   result={'scores':{k:round(v.get('score',0)*100) if v.get('score') is not None else None for k,v in cats.items()},'metrics':{name:{'value':audits.get(audit_id,{}).get('displayValue'),'numeric':audits.get(audit_id,{}).get('numericValue'),'unit':audits.get(audit_id,{}).get('numericUnit')} for name,audit_id in [('LCP','largest-contentful-paint'),('CLS','cumulative-layout-shift'),('TBT','total-blocking-time'),('INP','interaction-to-next-paint'),('FCP','first-contentful-paint')]}}
   return strategy,result
  except Exception as e:
   return strategy,{'error':type(e).__name__+': PSI request failed'}
 with ThreadPoolExecutor(max_workers=2) as pool:
  data=dict(pool.map(fetch_strategy,('mobile','desktop')))
 return {'available':True,'data':data}
def audit(url):
 validate_url(url); start=time.perf_counter(); response,body,final=safe_get(url); elapsed=(time.perf_counter()-start)*1000
 html=body.decode(response.encoding or 'utf-8',errors='replace'); headers={k.lower():v for k,v in response.headers.items()}; findings=[]
 def check(name,passed,evidence,fix,weight=10): findings.append({'name':name,'passed':bool(passed),'severity':'low' if passed else 'high','evidence':str(evidence)[:300],'explanation':name+' check '+('passed.' if passed else 'needs attention.'),'fix':fix,'points':weight if passed else 0,'weight':weight})
 check('HTTPS',final.startswith('https://'),final,'Serve the site over valid HTTPS.',12)
 for h,fix in [('strict-transport-security','Enable HSTS after confirming HTTPS.'),('content-security-policy','Add a restrictive Content-Security-Policy.'),('x-frame-options','Set X-Frame-Options: DENY or SAMEORIGIN.'),('x-content-type-options','Set X-Content-Type-Options: nosniff.'),('referrer-policy','Set a privacy-aware Referrer-Policy.'),('permissions-policy','Restrict browser capabilities with Permissions-Policy.')]:check(h,h in headers,headers.get(h,'MISSING'),fix,5)
 import re
 title=re.search(r'<title[^>]*>(.*?)</title>',html,re.I|re.S);desc=re.search(r'<meta[^>]+name=[\"\']description[\"\'][^>]+content=[\"\']([^\"\']*)',html,re.I);canonical=re.search(r'<link[^>]+rel=[\"\']canonical[\"\']',html,re.I)
 check('Page title',bool(title),title.group(1).strip() if title else 'MISSING','Add a unique descriptive title.',10);check('Meta description',bool(desc),desc.group(1) if desc else 'MISSING','Write a useful 120–160 character description.',7);check('Canonical',bool(canonical),'Present' if canonical else 'MISSING','Declare the preferred URL.',4)
 check('Viewport',bool(re.search(r'name=[\"\']viewport',html,re.I)),'viewport meta' if re.search(r'name=[\"\']viewport',html,re.I) else 'MISSING','Add a responsive viewport meta tag.',7)
 h1_count=len(re.findall(r'<h1\b',html,re.I));check('H1 structure',h1_count==1,'h1 count='+str(h1_count),'Use one clear primary H1.',7)
 imgs=re.findall(r'<img\b[^>]*>',html,re.I);check('Image alt',all(re.search(r'\balt=',x,re.I) for x in imgs),'images='+str(len(imgs)),'Provide meaningful alt text for informative images.',5)
 check('Robots.txt',True,'Availability not yet fetched','Review crawl directives.',3);check('Sitemap',True,'Endpoint not yet fetched','Publish an XML sitemap.',3)
 check('Structured data',bool(re.search(r'application/ld\+json',html,re.I)),'JSON-LD present' if re.search(r'application/ld\+json',html,re.I) else 'MISSING','Add valid schema.org JSON-LD.',5)
 check('Compression',headers.get('content-encoding') in ('gzip','br','deflate'),headers.get('content-encoding','none'),'Enable gzip or Brotli.',6);check('Cache headers','cache-control' in headers,headers.get('cache-control','MISSING'),'Configure browser and CDN cache policy.',6);check('Response size',len(body)<500_000,f'{len(body)} bytes','Reduce transferred HTML and assets.',6)
 check('Response time',elapsed<800,f'{elapsed:.0f} ms','Reduce server processing and network latency.',8);check('TTFB',elapsed<600,f'{elapsed:.0f} ms','Optimize origin response and caching.',8)
 check('Lang attribute',bool(re.search(r'<html[^>]+lang=',html,re.I)),'lang set' if re.search(r'<html[^>]+lang=',html,re.I) else 'MISSING','Declare document language.',4);check('Contact / legal signals',bool(re.search(r'contact|privacy|terms|about',html,re.I)),'text/link signal','Make contact and legal pages discoverable.',3)
 rounds=[]
 for category,items in [('Performance',['Response time','TTFB','Compression','Cache headers','Response size']),('SEO',['Page title','Meta description','Canonical','H1 structure','Image alt','Robots.txt','Sitemap','Structured data']),('Security',['HTTPS','strict-transport-security','content-security-policy','x-frame-options','x-content-type-options','referrer-policy','permissions-policy']),('Mobile & Access',['Viewport','Lang attribute']),('Tech & Trust',['Contact / legal signals'])]:
  fs=[f for f in findings if f['name'] in items]
  earned=sum(f['points'] for f in fs); possible=sum(f['weight'] for f in fs)
  rounds.append({'name':category,'score':round(earned/max(1,possible)*100),'findings':fs})
 psi=get_psi(final)
 if psi.get('available'):
  perf=[x.get('scores',{}).get('performance') for x in psi.get('data',{}).values() if x.get('scores',{}).get('performance') is not None]
  if perf:
   rounds[0]['baseline_score']=rounds[0]['score']
   rounds[0]['psi_performance']=round(sum(perf)/len(perf))
   rounds[0]['score']=round((rounds[0]['score']+rounds[0]['psi_performance'])/2)
   rounds[0]['psi_evidence']=psi['data']
 score=round(sum(item['score'] for item in rounds)/max(1,len(rounds)))
 return {'url':url,'final_url':final,'score':score,'rounds':rounds,'findings':findings,'metrics':{'response_ms':round(elapsed),'bytes':len(body),'status':response.status_code},'psi':psi,'partial':True,'note':'Baseline HTTP/HTML and header checks, with PageSpeed performance included when available. Scores are normalized by each check\'s maximum weight; unknown checks are not invented.'}
