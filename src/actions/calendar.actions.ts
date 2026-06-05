"use server";

import { google } from "googleapis";

// Configuración de la Service Account
// Deben existir estas variables de entorno (.env)
const GOOGLE_PRIVATE_KEY = process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n');
const GOOGLE_CLIENT_EMAIL = process.env.GOOGLE_CLIENT_EMAIL;
const GOOGLE_CALENDAR_ID = process.env.GOOGLE_CALENDAR_ID || 'primary';

let jwtClient: any;

if (GOOGLE_PRIVATE_KEY && GOOGLE_CLIENT_EMAIL) {
  jwtClient = new google.auth.JWT({
    email: GOOGLE_CLIENT_EMAIL,
    key: GOOGLE_PRIVATE_KEY,
    scopes: ['https://www.googleapis.com/auth/calendar']
  });
}

const calendar = google.calendar({ version: "v3", auth: jwtClient });

export async function createGoogleCalendarEvent(data: {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
}): Promise<string | null> {
  if (!jwtClient) {
    console.warn("Credenciales de Google Calendar no configuradas. Saltando integración.");
    return null;
  }

  try {
    const response = await calendar.events.insert({
      calendarId: GOOGLE_CALENDAR_ID,
      requestBody: {
        summary: data.title,
        description: data.description,
        start: {
          dateTime: data.startTime.toISOString(),
          timeZone: "America/Lima", // Ajusta tu zona horaria si es necesario
        },
        end: {
          dateTime: data.endTime.toISOString(),
          timeZone: "America/Lima",
        },
      },
    });

    return response.data.id || null;
  } catch (error) {
    console.error("Error creando evento en Google Calendar:", error);
    return null; // Don't crash si ocurre error externo
  }
}

export async function updateGoogleCalendarEvent(eventId: string, data: {
  title: string;
  description: string;
  startTime: Date;
  endTime: Date;
}) {
  if (!jwtClient) return null;

  try {
    const response = await calendar.events.update({
      calendarId: GOOGLE_CALENDAR_ID,
      eventId: eventId,
      requestBody: {
        summary: data.title,
        description: data.description,
        start: {
          dateTime: data.startTime.toISOString(),
          timeZone: "America/Lima",
        },
        end: {
          dateTime: data.endTime.toISOString(),
          timeZone: "America/Lima",
        },
      },
    });
    return response.data.id || null;
  } catch (error) {
    console.error("Error actualizando evento en Google Calendar:", error);
    return null;
  }
}

export async function deleteGoogleCalendarEvent(eventId: string) {
  if (!jwtClient) return;

  try {
    await calendar.events.delete({
      calendarId: GOOGLE_CALENDAR_ID,
      eventId: eventId,
    });
  } catch (error) {
    console.error("Error eliminando evento en Google Calendar:", error);
  }
}
