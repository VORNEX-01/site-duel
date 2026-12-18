from rest_framework.throttling import SimpleRateThrottle


class DuelCreateThrottle(SimpleRateThrottle):
    """Keep expensive live audits limited without throttling public reads."""

    scope = "duel_create"

    def get_cache_key(self, request, view):
        if request.user and request.user.is_authenticated:
            ident = request.user.pk
        else:
            ident = self.get_ident(request)

        return self.cache_format % {
            "scope": self.scope,
            "ident": ident,
        }
