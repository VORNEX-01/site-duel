from django.contrib import admin
from django.urls import path
from duels import views
urlpatterns=[path('admin/',admin.site.urls),path('health/',views.health),path('api/duels/',views.create_duel),path('api/duels/<slug:slug>/',views.get_duel),path('api/leaderboard/',views.leaderboard)]
