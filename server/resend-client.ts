import { Resend } from 'resend';
import { db } from './db';
import { sql } from 'drizzle-orm';

let connectionSettings: any;

async function getConnectorCredentials(): Promise<{ apiKey: string; fromEmail: string } | null> {
  try {
    const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
    const xReplitToken = process.env.REPL_IDENTITY 
      ? 'repl ' + process.env.REPL_IDENTITY 
      : process.env.WEB_REPL_RENEWAL 
      ? 'depl ' + process.env.WEB_REPL_RENEWAL 
      : null;

    if (!xReplitToken || !hostname) {
      console.log('[Resend] Connector credentials not available (no token or hostname)');
      return null;
    }

    connectionSettings = await fetch(
      'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
      {
        headers: {
          'Accept': 'application/json',
          'X_REPLIT_TOKEN': xReplitToken
        }
      }
    ).then(res => res.json()).then(data => data.items?.[0]);

    if (!connectionSettings || !connectionSettings.settings?.api_key) {
      console.log('[Resend] Connector available but no API key configured');
      return null;
    }
    
    console.log('[Resend] Using Replit connector credentials');
    return {
      apiKey: connectionSettings.settings.api_key, 
      fromEmail: connectionSettings.settings.from_email || 'info@washbizhub.com'
    };
  } catch (error) {
    console.error('[Resend] Connector fetch failed:', error instanceof Error ? error.message : 'Unknown error');
    return null;
  }
}

function getDirectApiCredentials(): { apiKey: string; fromEmail: string } | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.log('[Resend] Direct API key (RESEND_API_KEY) not configured');
    return null;
  }
  
  console.log('[Resend] Using direct RESEND_API_KEY environment variable');
  return {
    apiKey,
    fromEmail: 'info@washbizhub.com'
  };
}

export async function getResendClient(): Promise<{ client: Resend; fromEmail: string }> {
  // First try: Replit connector (preferred for managed credentials)
  const connectorCreds = await getConnectorCredentials();
  if (connectorCreds) {
    return {
      client: new Resend(connectorCreds.apiKey),
      fromEmail: connectorCreds.fromEmail
    };
  }

  // Fallback: Direct API key from environment
  const directCreds = getDirectApiCredentials();
  if (directCreds) {
    return {
      client: new Resend(directCreds.apiKey),
      fromEmail: directCreds.fromEmail
    };
  }

  // Neither method available
  throw new Error('Email service not configured. Set up Resend connector or RESEND_API_KEY environment variable.');
}

// P4.4 — log every send to email_log so the Resend webhook can update status
// later. Failure-tolerant: logging errors never block the email send.
async function logEmailSent(args: {
  messageId: string;
  to: string;
  subject: string;
  source?: string;
}): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO email_log (message_id, to_address, subject, source, status)
      VALUES (${args.messageId}, ${args.to.slice(0, 320)}, ${args.subject.slice(0, 500)}, ${args.source || null}, 'sent')
      ON CONFLICT (message_id) DO NOTHING
    `);
  } catch (err: any) {
    // Don't throw — table missing or DB hiccup must NEVER block a transactional email.
    console.error('[email_log] insert failed (non-blocking):', err?.message || err);
  }
}

async function logEmailFailed(args: {
  to: string;
  subject: string;
  source?: string;
  errorMessage: string;
}): Promise<void> {
  try {
    await db.execute(sql`
      INSERT INTO email_log (to_address, subject, source, status, error_message)
      VALUES (${args.to.slice(0, 320)}, ${args.subject.slice(0, 500)}, ${args.source || null}, 'failed', ${args.errorMessage.slice(0, 1000)})
    `);
  } catch (err: any) {
    console.error('[email_log] failure-row insert failed (non-blocking):', err?.message || err);
  }
}

export async function sendEmail(options: {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  /** P4.4 — tag this send so the email_log/webhook can group by funnel/product. */
  source?: string;
  /** Resend file attachments — used for Acquisition Memo PDF delivery. */
  attachments?: Array<{ filename: string; content: Buffer | string }>;
  /**
   * Idempotency window in minutes. If a successful email with the same
   * recipient + subject was already sent within this window, skip the send
   * and return success. Use for transactional emails that webhooks/cron can
   * accidentally fire twice (e.g. upgrade confirmation, welcome).
   */
  dedupeWindowMinutes?: number;
}): Promise<{ success: boolean; error?: string; messageId?: string; deduped?: boolean }> {
  const toForLog = Array.isArray(options.to) ? options.to[0] : options.to;

  // Dedup guard — check email_log for a recent successful send to the same
  // recipient with the same subject. Failure-tolerant: if the lookup errors,
  // we proceed with the send rather than block a transactional email.
  if (options.dedupeWindowMinutes && options.dedupeWindowMinutes > 0 && toForLog) {
    try {
      const windowMin = Math.min(options.dedupeWindowMinutes, 1440);
      const recent: any = await db.execute(sql`
        SELECT 1 FROM email_log
        WHERE to_address = ${toForLog.slice(0, 320)}
          AND subject = ${options.subject.slice(0, 500)}
          AND status = 'sent'
          AND created_at > NOW() - (${windowMin} || ' minutes')::interval
        LIMIT 1
      `);
      const rows = recent?.rows ?? recent ?? [];
      if (Array.isArray(rows) && rows.length > 0) {
        console.log(`[Resend] Dedup hit — skipping duplicate "${options.subject}" to ${toForLog} (within ${windowMin}min)`);
        return { success: true, deduped: true };
      }
    } catch (err: any) {
      console.error('[email_log] dedup lookup failed (proceeding with send):', err?.message || err);
    }
  }

  try {
    const { client, fromEmail } = await getResendClient();
    
    console.log(`[Resend] Sending email to ${Array.isArray(options.to) ? options.to.join(', ') : options.to} - Subject: ${options.subject}${options.source ? ` [${options.source}]` : ''}`);
    
    const result = await client.emails.send({
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text,
      replyTo: options.replyTo,
      attachments: options.attachments as any,
    } as any);

    if (result.error) {
      console.error('[Resend] Send failed:', result.error);
      await logEmailFailed({ to: toForLog || 'unknown', subject: options.subject, source: options.source, errorMessage: result.error.message });
      return { success: false, error: result.error.message };
    }

    const messageId = result.data?.id;
    console.log(`[Resend] Email sent successfully, ID: ${messageId}`);
    if (messageId && toForLog) {
      await logEmailSent({ messageId, to: toForLog, subject: options.subject, source: options.source });
    }
    return { success: true, messageId };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Resend] Email send error:', errorMessage);
    await logEmailFailed({ to: toForLog || 'unknown', subject: options.subject, source: options.source, errorMessage });
    return { success: false, error: errorMessage };
  }
}
