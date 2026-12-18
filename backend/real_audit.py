from duels.audit import audit
for url in ['https://example.com','https://www.wikipedia.org']:
 try:
  result=audit(url)
  print(url, result['score'], result['metrics'],len(result['findings']))
 except Exception as e: print(url,'FAILED',type(e).__name__,str(e))
