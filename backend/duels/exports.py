from io import BytesIO

from django.http import HttpResponse
from django.shortcuts import get_object_or_404, render
from PIL import Image, ImageDraw, ImageFont
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas

from .models import Duel


def share_page(request, slug):
    duel = get_object_or_404(Duel, slug=slug)
    payload = duel.payload or {}
    return render(
        request,
        "duels/share.html",
        {
            "duel": duel,
            "payload": payload,
            "frontend_url": "https://site-duel.pages.dev/#result",
        },
    )


def og_image(request, slug):
    duel = get_object_or_404(Duel, slug=slug)
    payload = duel.payload or {}
    image = Image.new("RGB", (1200, 630), (18, 18, 18))
    draw = ImageDraw.Draw(image)
    font_path = "C:/Windows/Fonts/arialbd.ttf"
    try:
        title = ImageFont.truetype(font_path, 68)
        score = ImageFont.truetype(font_path, 116)
        mono = ImageFont.truetype("C:/Windows/Fonts/consola.ttf", 26)
    except OSError:
        title = score = mono = ImageFont.load_default()
    draw.rectangle((40, 40, 1160, 590), outline=(201, 154, 46), width=3)
    draw.text((80, 82), "SITE DUEL / VORNEX", font=mono, fill=(201, 154, 46))
    draw.text((80, 155), "WEBSITE AUDIT FACE-OFF", font=title, fill=(236, 232, 223))
    draw.text(
        (100, 300),
        str(payload.get("you", {}).get("score", "—")),
        font=score,
        fill=(226, 187, 89),
    )
    draw.text(
        (600, 300),
        str(payload.get("rival", {}).get("score", "—")),
        font=score,
        fill=(255, 130, 108),
    )
    draw.text((100, 455), str(duel.you_url)[:45], font=mono, fill=(189, 184, 171))
    draw.text((600, 455), str(duel.rival_url)[:45], font=mono, fill=(189, 184, 171))
    draw.text(
        (80, 535),
        "FIVE ROUNDS / EVIDENCE-BASED / SITE-DUEL.PAGES.DEV",
        font=mono,
        fill=(236, 232, 223),
    )
    output = BytesIO()
    image.save(output, format="PNG")
    return HttpResponse(output.getvalue(), content_type="image/png")


def pdf_export(request, slug):
    duel = get_object_or_404(Duel, slug=slug)
    payload = duel.payload or {}
    output = BytesIO()
    doc = canvas.Canvas(output, pagesize=A4)
    width, height = A4
    doc.setFillColorRGB(0.07, 0.07, 0.07)
    doc.rect(0, 0, width, height, fill=1, stroke=0)
    doc.setFillColorRGB(0.79, 0.60, 0.18)
    doc.setFont("Helvetica-Bold", 24)
    doc.drawString(48, height - 58, "SITE DUEL / VORNEX")
    doc.setFillColorRGB(0.92, 0.91, 0.87)
    doc.setFont("Helvetica-Bold", 18)
    doc.drawString(48, height - 92, "WEBSITE AUDIT REPORT")
    doc.setFont("Helvetica", 10)
    doc.drawString(
        48,
        height - 118,
        "Match: "
        + slug
        + " | Winner: "
        + str(payload.get("winner", "DRAW"))
        + " | Margin: "
        + str(payload.get("margin", 0)),
    )
    y = height - 160
    for label, key in [("YOU", "you"), ("RIVAL", "rival"), ("THIRD", "third")]:
        audit = payload.get(key)
        if not audit:
            continue
        doc.setFillColorRGB(
            0.79, 0.60, 0.18
        ) if label == "YOU" else doc.setFillColorRGB(0.9, 0.28, 0.18)
        doc.setFont("Helvetica-Bold", 14)
        doc.drawString(
            48,
            y,
            label
            + " / "
            + str(audit.get("url", ""))[:65]
            + " / SCORE "
            + str(audit.get("score", "—")),
        )
        y -= 22
        doc.setFillColorRGB(0.92, 0.91, 0.87)
        doc.setFont("Helvetica", 9)
        for finding in audit.get("findings", [])[:18]:
            line = (
                ("PASS" if finding.get("passed") else "FIX")
                + " | "
                + str(finding.get("name", ""))
                + " | "
                + str(finding.get("evidence", ""))[:90]
            )
            doc.drawString(58, y, line[:125])
            y -= 13
            if y < 70:
                doc.showPage()
                y = height - 60
                doc.setFillColorRGB(0.92, 0.91, 0.87)
                doc.setFont("Helvetica", 9)
        y -= 12
    doc.save()
    return HttpResponse(
        output.getvalue(),
        content_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="site-duel-{slug}.pdf"'},
    )


def svg_badge(request, slug):
    duel = get_object_or_404(Duel, slug=slug)
    payload = duel.payload or {}
    you = payload.get("you", {}).get("score", "—")
    rival = payload.get("rival", {}).get("score", "—")
    winner = str(payload.get("winner", "DRAW"))
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" width="600" height="110" viewBox="0 0 600 110"><rect width="600" height="110" fill="#121212"/><rect x="1" y="1" width="598" height="108" fill="none" stroke="#c99a2e"/><text x="20" y="34" fill="#c99a2e" font-family="monospace" font-size="17">SITE DUEL / VORNEX</text><text x="20" y="78" fill="#ece8df" font-family="monospace" font-size="20">{you} vs {rival} — {winner}</text><text x="570" y="95" text-anchor="end" fill="#bdb8ab" font-family="monospace" font-size="12">SITE-DUEL.PAGES.DEV</text></svg>'
    return HttpResponse(svg, content_type="image/svg+xml")
