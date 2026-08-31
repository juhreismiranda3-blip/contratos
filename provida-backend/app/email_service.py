"""
Disparo real de e-mail via Resend. O template abaixo é o mesmo que foi
prototipado e aprovado no botão "Ver e-mail" do protótipo — aqui ele
efetivamente sai.

Se preferirem usar o SMTP institucional do hospital em vez do Resend,
troque só o corpo de `_send()` por uma chamada smtplib; o resto
(templates, pontos de disparo) não muda.
"""
import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

from app.config import settings

logger = logging.getLogger("email")

BRAND_PRIMARY = "#0E4F42"
BRAND_TEXT_MUTED = "#64748B"
BRAND_BORDER = "#E4E9F0"


def _resolve_provider() -> str:
    """Decide como enviar: 'smtp', 'resend' ou 'dev' (só loga)."""
    if settings.EMAIL_PROVIDER == "smtp":
        return "smtp"
    if settings.EMAIL_PROVIDER == "resend":
        return "resend"
    # auto
    if settings.SMTP_HOST:
        return "smtp"
    if settings.RESEND_API_KEY:
        return "resend"
    return "dev"


def _send_smtp(to: str, subject: str, html: str):
    msg = MIMEMultipart("alternative")
    msg["Subject"] = subject
    msg["From"] = settings.EMAIL_FROM
    msg["To"] = to
    msg.attach(MIMEText(html, "html", "utf-8"))
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=20) as server:
        if settings.SMTP_USE_TLS:
            server.starttls()
        if settings.SMTP_USER:
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
        server.sendmail(settings.SMTP_USER or settings.EMAIL_FROM, [to], msg.as_string())
    logger.info("E-mail enviado via SMTP para %s — %s", to, subject)


def _send_resend(to: str, subject: str, html: str):
    import resend
    resend.api_key = settings.RESEND_API_KEY
    return resend.Emails.send({"from": settings.EMAIL_FROM, "to": [to], "subject": subject, "html": html})


def _send(to: str, subject: str, html: str):
    provider = _resolve_provider()
    if provider == "dev":
        logger.warning("Nenhum provedor de e-mail configurado (SMTP_HOST ou RESEND_API_KEY) — e-mail NÃO enviado (modo dev). Assunto: %s", subject)
        return None
    try:
        if provider == "smtp":
            return _send_smtp(to, subject, html)
        return _send_resend(to, subject, html)
    except Exception:
        logger.exception("Falha ao enviar e-mail (%s) para %s", provider, to)
        raise


def _wrapper(body_html: str) -> str:
    return f"""
    <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto;">
      <div style="background:{BRAND_PRIMARY}; padding: 18px 22px; text-align:center;">
        <span style="color:#fff; font-weight:800; font-size:20px; letter-spacing:-0.5px;">PRO<span style="color:#7dc843;">VIDA</span></span>
      </div>
      <div style="padding: 24px 26px; background:#fff;">
        {body_html}
        <p style="font-size:11.5px; color:{BRAND_TEXT_MUTED}; line-height:1.5; margin-top:20px; border-top:1px solid {BRAND_BORDER}; padding-top:14px;">
          Este é um e-mail automático do sistema Provida Contratos. Não responda a esta mensagem.
        </p>
      </div>
    </div>
    """


def send_sla_alert(*, to: str, manager_first_name: str, contract_name: str, sla_name: str,
                    period: str, last_pct: float, target: float, criteria_label: str, deadline_str: str, alert_url: str):
    """Disparo automático quando um novo alerta de SLA é gerado (ver sync_alerts)."""
    rows = [
        ("Período", period), ("Resultado", f"{last_pct}%"), ("Meta contratual", f"{target}%"),
        ("Critério", criteria_label), ("Prazo para resposta", deadline_str),
    ]
    rows_html = "".join(
        f'<tr style="border-bottom:1px solid {BRAND_BORDER};"><td style="padding:8px 0; color:{BRAND_TEXT_MUTED};">{k}</td>'
        f'<td style="padding:8px 0; color:#1B2733; font-weight:600; text-align:right;">{v}</td></tr>'
        for k, v in rows
    )
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {manager_first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 18px;">
        O indicador <strong>{sla_name}</strong> do contrato <strong>{contract_name}</strong> ficou abaixo da meta estabelecida.
      </p>
      <table style="width:100%; border-collapse:collapse; font-size:13px; margin-bottom:22px;">{rows_html}</table>
      <div style="text-align:center; margin:22px 0;">
        <a href="{alert_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Responder alerta no sistema
        </a>
      </div>
    """
    return _send(to, f"[Provida Contratos] Alerta de SLA: {sla_name} abaixo da meta", _wrapper(body))


def send_contract_request_concordancia(*, to: str, first_name: str, request_name: str, requester_name: str, supplier: str, request_url: str):
    """Disparo quando uma solicitação de contrato precisa da concordância da outra área."""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 18px;">
        <strong>{requester_name}</strong> solicitou o contrato <strong>{request_name}</strong> (fornecedor: {supplier})
        e precisa da concordância do seu setor antes de seguir para a Qualidade.
      </p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{request_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Analisar solicitação
        </a>
      </div>
    """
    return _send(to, f"[Provida Contratos] Concordância necessária: {request_name}", _wrapper(body))


def send_contract_request_aprovacao(*, to: str, first_name: str, request_name: str, request_url: str):
    """Disparo para a Qualidade quando uma solicitação já concordada aguarda aprovação final."""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 18px;">
        A solicitação <strong>{request_name}</strong> já tem a concordância da outra área e aguarda sua aprovação final.
      </p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{request_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Analisar solicitação
        </a>
      </div>
    """
    return _send(to, f"[Provida Contratos] Aprovação pendente: {request_name}", _wrapper(body))


def send_contract_approved(*, to: str, first_name: str, contract_name: str, fill_url: str):
    """Disparo para o solicitante quando a Qualidade aprova — pode preencher o documento."""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 18px;">
        Sua solicitação para o contrato <strong>{contract_name}</strong> foi aprovada pela Qualidade.
        Agora você pode preencher o documento completo.
      </p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{fill_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Preencher contrato
        </a>
      </div>
    """
    return _send(to, f"[Provida Contratos] Aprovado: {contract_name} — preencha o documento", _wrapper(body))


def send_alert_response_notification(*, to: str, first_name: str, contract_name: str, sla_name: str,
                                      decision: str, opinion: str, responded_by_name: str, contract_url: str):
    """Disparo pra cada envolvido selecionado quando uma resposta de alerta é registrada."""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 10px;">
        <strong>{responded_by_name}</strong> registrou uma resposta para o alerta de <strong>{sla_name}</strong>
        do contrato <strong>{contract_name}</strong>.
      </p>
      <p style="font-size:13px; color:{BRAND_TEXT_MUTED}; margin:0 0 4px;"><strong>Decisão:</strong> {decision}</p>
      <p style="font-size:13px; color:{BRAND_TEXT_MUTED}; margin:0 0 18px;"><strong>Parecer:</strong> {opinion}</p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{contract_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Ver contrato
        </a>
      </div>
    """
    return _send(to, f"[Provida Contratos] Resposta registrada: {sla_name}", _wrapper(body))


def send_password_reset(*, to: str, first_name: str, new_password: str, login_url: str):
    """Disparo quando a Qualidade/Administrador redefine a senha de um usuário."""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 10px;">
        Sua senha de acesso ao Provida Contratos foi redefinida.
      </p>
      <p style="font-size:14px; color:#1B2733; margin:0 0 18px;">Nova senha temporária: <strong>{new_password}</strong></p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{login_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Acessar o sistema
        </a>
      </div>
    """
    return _send(to, "[Provida Contratos] Sua senha foi redefinida", _wrapper(body))


def send_revision_reminder(*, to: str, first_name: str, contract_name: str, revision_date_str: str, days_left: int, contract_url: str):
    """Disparo quando a data de revisão de um contrato está se aproximando (ver scheduler.run_revision_reminders)."""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 18px;">
        O contrato <strong>{contract_name}</strong> está previsto para revisão em <strong>{revision_date_str}</strong>
        ({days_left} {"dia" if days_left == 1 else "dias"} a partir de hoje). Vale revisar as responsabilidades e
        confirmar se o documento ainda reflete o processo atual.
      </p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{contract_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Ver contrato
        </a>
      </div>
    """
    return _send(to, f"[Provida Contratos] Revisão se aproximando: {contract_name}", _wrapper(body))
def send_welcome_access(*, to: str, first_name: str, login_url: str, temp_password: str | None = None):
    """Disparo manual (botão 'Enviar acesso' na tela de Usuários)."""
    pw_line = f'<p style="font-size:14px; color:#1B2733;">Senha temporária: <strong>{temp_password}</strong></p>' if temp_password else ""
    body = f"""
      <p style="font-size:14px; color:#1B2733; margin:0 0 14px;">Olá, {first_name},</p>
      <p style="font-size:14px; color:#1B2733; line-height:1.6; margin:0 0 18px;">
        Seu acesso ao Provida Contratos foi criado. {pw_line}
      </p>
      <div style="text-align:center; margin:22px 0;">
        <a href="{login_url}" style="display:inline-block; background:{BRAND_PRIMARY}; color:#fff; padding:11px 26px; border-radius:8px; font-weight:600; font-size:13.5px; text-decoration:none;">
          Acessar o sistema
        </a>
      </div>
    """
    return _send(to, "[Provida Contratos] Seu acesso foi criado", _wrapper(body))
