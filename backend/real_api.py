import os
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
import django
django.setup()
from rest_framework.test import APIClient
c=APIClient(); r=c.post('/api/duels/',{'you':'https://example.com','rival':'https://www.wikipedia.org'},format='json')
print('API status',r.status_code,'winner',r.data.get('winner'))
for k in ('you','rival'): print(k,r.data.get(k,{}).get('score'),r.data.get(k,{}).get('metrics'))
