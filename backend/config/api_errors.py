from django.http import JsonResponse
from rest_framework.views import exception_handler as drf_exception_handler


def json_404(request, exception):
    return JsonResponse({"detail": "Route not found.", "status": 404}, status=404)


def json_500(request):
    return JsonResponse({"detail": "Internal server error.", "status": 500}, status=500)


def api_exception_handler(exc, context):
    response = drf_exception_handler(exc, context)
    if response is None:
        return None
    if not isinstance(response.data, dict):
        response.data = {"detail": str(response.data)}
    elif "detail" not in response.data:
        response.data = {"detail": "Request failed.", "errors": response.data}
    return response
