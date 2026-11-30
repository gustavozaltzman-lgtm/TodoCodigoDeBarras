import { Resend } from "resend";
import { INTEREST_LABELS, SECTOR_LABELS } from "@/lib/content/lead-scoring";

const TYPE_LABELS: Record<string, string> = {
  general: "Consulta general",
  quote: "Solicitud de cotización",
  product: "Consulta de producto",
};

export type LeadNotificationPayload = {
  id: number;
  type: "general" | "quote" | "product";
  name: string;
  company: string | null;
  email: string;
  phone: string | null;
  country: string | null;
  quantity: string | null;
  interest: string | null;
  sector: string | null;
  message: string;
  sourceUrl: string | null;
};

// Punto de extension para integraciones futuras (HubSpot, Zoho, Salesforce,
// email marketing): agregar la llamada correspondiente aca, sin tocar la
// logica de los formularios que llaman a esta funcion.
export async function notifyNewLead(payload: LeadNotificationPayload) {
  await sendEmailNotification(payload);
}

async function sendEmailNotification(payload: LeadNotificationPayload) {
  const apiKey = process.env.RESEND_API_KEY;
  const to = process.env.LEADS_NOTIFICATION_EMAIL;

  if (!apiKey || !to) return;

  const resend = new Resend(apiKey);

  try {
    await resend.emails.send({
      // Remitente: el sandbox de Resend solo entrega al dueno de la cuenta; con
      // un dominio verificado se configura LEADS_FROM_EMAIL.
      from: process.env.LEADS_FROM_EMAIL || "TodoCodigoDeBarras <onboarding@resend.dev>",
      to,
      replyTo: payload.email,
      subject: `Nueva consulta: ${TYPE_LABELS[payload.type]} — ${payload.name}`,
      text: [
        `Tipo: ${TYPE_LABELS[payload.type]}`,
        `Nombre: ${payload.name}`,
        payload.company ? `Empresa: ${payload.company}` : null,
        `Email: ${payload.email}`,
        payload.phone ? `Teléfono: ${payload.phone}` : null,
        payload.country ? `País: ${payload.country}` : null,
        payload.quantity ? `Cantidad/volumen: ${payload.quantity}` : null,
        payload.interest ? `Busca: ${INTEREST_LABELS[payload.interest] ?? payload.interest}` : null,
        payload.sector ? `Sector: ${SECTOR_LABELS[payload.sector] ?? payload.sector}` : null,
        payload.sourceUrl ? `Origen: ${payload.sourceUrl}` : null,
        "",
        "Mensaje:",
        payload.message,
        "",
        `Ver en el panel: /admin/consultas`,
      ]
        .filter(Boolean)
        .join("\n"),
    });
  } catch (error) {
    console.error("Error enviando notificacion de lead:", error);
  }
}
