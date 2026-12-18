import secrets
from concurrent.futures import ThreadPoolExecutor
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view, throttle_classes
from rest_framework.response import Response
from rest_framework import status
from .audit import audit,AuditError
from .models import Duel
from .throttles import DuelCreateThrottle
@api_view(['GET'])
def health(request): return Response({'status':'ok','service':'site-duel-api'})
@api_view(['POST'])
@throttle_classes([DuelCreateThrottle])
def create_duel(request):
 you=request.data.get('you',''); rival=request.data.get('rival',''); third=request.data.get('third','')
 if not you or not rival:return Response({'detail':'Provide two valid website URLs.'},status=400)
 urls=[you,rival]+([third] if third else [])
 try:
  with ThreadPoolExecutor(max_workers=len(urls)) as pool:
   futures=[pool.submit(audit,url) for url in urls]
   audited=[future.result() for future in futures]
 except AuditError as e:return Response({'detail':str(e)},status=400)
 except Exception as e:return Response({'detail':'A site blocked or interrupted the audit. Partial audit unavailable: '+type(e).__name__},status=502)
 a,b=audited[0],audited[1]
 c=audited[2] if len(audited)>2 else None
 ranking=[('YOU',a['score']),('RIVAL',b['score'])]+([('THIRD',c['score'])] if c else [])
 ordered=sorted((score for _,score in ranking),reverse=True)
 winner='DRAW' if len(ordered)>1 and ordered[0]==ordered[1] else next(name for name,score in ranking if score==ordered[0])
 margin=ordered[0]-ordered[1] if len(ordered)>1 else 0
 slug=secrets.token_urlsafe(8).replace('-','').replace('_','')
 payload={'slug':slug,'you':a,'rival':b,'third':c,'winner':winner,'margin':margin,'methodology':'Normalized weighted HTML/header checks with Google PageSpeed Insights performance where available. Category scores and mobile/desktop PSI metrics are shown separately.'}
 Duel.objects.create(slug=slug,you_url=you,rival_url=rival,you_score=a['score'],rival_score=b['score'],payload=payload)
 return Response(payload)
@api_view(['GET'])
def get_duel(request,slug):return Response(get_object_or_404(Duel,slug=slug).payload)
@api_view(['GET'])
def leaderboard(request):
 items=[]
 for duel in Duel.objects.order_by('-created_at')[:20]:
  payload=duel.payload or {}
  you=payload.get('you') or {}; rival=payload.get('rival') or {}; third=payload.get('third')
  items.append({'slug':duel.slug,'you_url':duel.you_url,'rival_url':duel.rival_url,'you_score':duel.you_score,'rival_score':duel.rival_score,'third_url':third.get('url') if third else None,'third_score':third.get('score') if third else None,'winner':payload.get('winner','DRAW'),'created_at':duel.created_at,'you_rounds':[{'name':x.get('name'),'score':x.get('score')} for x in you.get('rounds',[])],'rival_rounds':[{'name':x.get('name'),'score':x.get('score')} for x in rival.get('rounds',[])],'third_rounds':[{'name':x.get('name'),'score':x.get('score')} for x in (third or {}).get('rounds',[])]})
 return Response(items)
