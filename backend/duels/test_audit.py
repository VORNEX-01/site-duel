import pytest
from unittest.mock import patch
from .audit import validate_url,AuditError,audit
@pytest.mark.parametrize('url',['file:///etc/passwd','http://127.0.0.1','http://localhost','https://user:pass@example.com','ftp://example.com','http://192.168.1.1'])
def test_reject_unsafe_urls(url):
 with pytest.raises(AuditError):validate_url(url)
def test_category_scores_are_bounded_and_evidence_is_present():
 class Response:
  status_code=200;encoding='utf-8';headers={'content-type':'text/html','cache-control':'max-age=300','content-encoding':'gzip'}
 html=b'<html lang="en"><head><title>Test</title><meta name="description" content="A test page"><meta name="viewport" content="width=device-width"></head><body><h1>Test</h1></body></html>'
 with patch('duels.audit.validate_url'),patch('duels.audit.safe_get',return_value=(Response(),html,'https://audit.test')):
  result=audit('https://audit.test')
 assert 0<=result['score']<=100
 assert len(result['rounds'])==5
 assert all(0<=r['score']<=100 for r in result['rounds'])
 assert all('evidence' in f and 'fix' in f for f in result['findings'])
 assert result['psi']['available'] is False
 assert all(0 <= item['score'] <= 100 for item in result['rounds'])
 assert result['score'] == round(sum(item['score'] for item in result['rounds']) / len(result['rounds']))
 assert all('weight' in finding for finding in result['findings'])
