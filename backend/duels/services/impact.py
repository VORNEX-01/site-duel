def revenue_at_risk(monthly_visitors, value_per_conversion, conversion_gap=0.01):
    return (
        max(0, monthly_visitors) * max(0, value_per_conversion) * max(0, conversion_gap)
    )


def score_gain(check_weight, round_total_weight, round_count=5, psi_blended=False):
    if round_total_weight <= 0 or round_count <= 0:
        return 0.0
    blend = 2 if psi_blended else 1
    return round((check_weight / round_total_weight) * (100 / round_count) / blend, 1)
