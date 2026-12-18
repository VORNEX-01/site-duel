from django.core.management.base import BaseCommand
from duels.audit import audit
from duels.models import Duel
class Command(BaseCommand):
 help='Create an idempotent showcase duel using live audits of public sites.'
 def handle(self,*args,**kwargs):
  a_url='https://example.com';b_url='https://www.wikipedia.org'
  if Duel.objects.filter(you_url=a_url,rival_url=b_url).exists():self.stdout.write('Showcase duel already exists.');return
  a=audit(a_url);b=audit(b_url);winner='YOU' if a['score']>b['score'] else 'RIVAL' if b['score']>a['score'] else 'DRAW'
  payload={'you':a,'rival':b,'winner':winner,'margin':abs(a['score']-b['score']),'methodology':'Live baseline audit. PSI data is included only when available.'}
  Duel.objects.create(slug='showcase-example-wikipedia',you_url=a_url,rival_url=b_url,you_score=a['score'],rival_score=b['score'],payload=payload)
  self.stdout.write(self.style.SUCCESS('Seeded real showcase duel: '+str(a['score'])+' vs '+str(b['score'])+' ('+winner+')'))
