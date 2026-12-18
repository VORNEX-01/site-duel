import secrets
from concurrent.futures import ThreadPoolExecutor
from django.http import JsonResponse
from django.shortcuts import get_object_or_404
from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status
from .audit import audit,AuditError
from .models import Duel
@api_view(['GET'])
def health(request): return Response({'status':'ok','service':'site-duel-api'})
@api_view(['POST'])
def create_duel(request):
 you=request.data.get('you',''); rival=request.data.get('rival','')
 if not you or not rival:return Response({'detail':'Provide two valid website URLs.'},status=400)
 try:
  with ThreadPoolExecutor(max_workers=2) as pool:
   future_you=pool.submit(audit,you)
   future_rival=pool.submit(audit,rival)
   a=future_you.result()
   b=future_rival.result()
 except AuditError as e:return Response({'detail':str(e)},status=400)
 except Exception as e:return Response({'detail':'A site blocked or interrupted the audit. Partial audit unavailable: '+type(e).__name__},status=502)
 winner='YOU' if a['score']>b['score'] else 'RIVAL' if b['score']>a['score'] else 'DRAW'
 slug=secrets.token_urlsafe(8).replace('-','').replace('_','')
 payload={'you':a,'rival':b,'winner':winner,'margin':abs(a['score']-b['score']),'methodology':'Scores combine baseline HTTP/HTML and response-header checks with Google PageSpeed Insights data when available. PSI metrics are shown separately from the baseline score.'}
 Duel.objects.create(slug=slug,you_url=you,rival_url=rival,you_score=a['score'],rival_score=b['score'],payload=payload)
 return Response(payload)
@api_view(['GET'])
def get_duel(request,slug):return Response(get_object_or_404(Duel,slug=slug).payload)
@api_view(['GET'])
def leaderboard(request):return Response(list(Duel.objects.order_by('-created_at').values('slug','you_url','rival_url','you_score','rival_score','created_at')[:20]))
