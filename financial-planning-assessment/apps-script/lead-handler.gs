/**
 * CSXplore Financial Self-Assessment — Private Google Apps Script Lead Handler
 *
 * SECURITY MODEL:
 * 1. Strictly WRITE-ONLY (doPost appends leads; doGet never returns sheet data).
 * 2. Zero secrets in GitHub: SPREADSHEET_ID, SHEET_NAME, and NOTIFY_EMAIL are stored
 *    strictly in Apps Script -> Project Settings -> Script Properties.
 * 3. Defense-in-depth anti-spam: Honeypot check, minimum interaction-time check,
 *    client token validation, CacheService duplicate/burst rate-limiting,
 *    strict schema validation, and Google Sheets formula-injection sanitization.
 */

var MAX_PAYLOAD_BYTES = 8192;
var MAX_HOURLY_SUBMISSIONS = 40;
var DUPLICATE_WINDOW_SECONDS = 600; // 10 minutes

function doGet() {
  // Never expose spreadsheet data on GET
  return jsonResponse({ ok: false, message: 'Method not allowed.' });
}

function doPost(e) {
  try {
    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse({ ok: false, message: 'Empty request payload.' });
    }

    var raw = e.postData.contents;
    if (raw.length > MAX_PAYLOAD_BYTES) {
      return jsonResponse({ ok: false, message: 'Payload exceeds allowed limit.' });
    }

    var payload = JSON.parse(raw);

    // 1. Honeypot check: silently accept without saving so bots do not retry
    if (payload.honeypot && String(payload.honeypot).trim().length > 0) {
      return jsonResponse({ ok: true, message: 'Request received.' });
    }

    // 2. Minimum interaction-time & token check
    var elapsed = Number(payload.elapsedSeconds || 0);
    if (!Number.isFinite(elapsed) || elapsed < 3) {
      return jsonResponse({ ok: false, message: 'Please review your inputs before submitting.' });
    }
    if (!payload.clientToken || !/^\d{13}\.[a-z0-9]+$/.test(String(payload.clientToken))) {
      return jsonResponse({ ok: false, message: 'Invalid submission token.' });
    }

    // 3. Strict schema validation
    var fullName = cleanText(payload.fullName, 100);
    var phone = cleanText(payload.phone, 20);
    var email = cleanText(payload.email, 120).toLowerCase();
    var preferredMode = cleanText(payload.preferredMode, 20);
    var preferredTimeSlot = cleanText(payload.preferredTimeSlot, 60);
    var consentAccepted = payload.consentAccepted === true;

    if (fullName.length < 2) {
      return jsonResponse({ ok: false, message: 'Valid full name is required.' });
    }
    if (!/^\+91[6-9]\d{9}$/.test(phone)) {
      return jsonResponse({ ok: false, message: 'Valid Indian mobile number (+91) is required.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonResponse({ ok: false, message: 'Valid email address is required.' });
    }
    if (!consentAccepted) {
      return jsonResponse({ ok: false, message: 'Explicit consent is required.' });
    }

    // 4. Rate-limiting & duplicate suppression via CacheService
    var cache = CacheService.getScriptCache();
    var dupKey = 'dup_' + Utilities.base64Encode(phone + '|' + email).slice(0, 48);
    if (cache.get(dupKey)) {
      return jsonResponse({
        ok: true,
        message: 'Your request was already received. Detailed report unlocked!',
      });
    }

    var hourBucket = 'hr_' + Math.floor(Date.now() / 3600000);
    var hourCount = Number(cache.get(hourBucket) || '0');
    if (hourCount >= MAX_HOURLY_SUBMISSIONS) {
      return jsonResponse({
        ok: false,
        message: 'High request volume right now. Please try again in a few minutes.',
      });
    }
    cache.put(dupKey, '1', DUPLICATE_WINDOW_SECONDS);
    cache.put(hourBucket, String(hourCount + 1), 3600);

    // 5. Read private configuration from Script Properties
    var props = PropertiesService.getScriptProperties();
    var spreadsheetId = props.getProperty('SPREADSHEET_ID');
    var sheetName = props.getProperty('SHEET_NAME') || 'Leads';
    var notifyEmail = props.getProperty('NOTIFY_EMAIL') || '';

    if (!spreadsheetId) {
      return jsonResponse({ ok: false, message: 'Server configuration pending.' });
    }

    var ss = SpreadsheetApp.openById(spreadsheetId);
    var sheet = ss.getSheetByName(sheetName);
    if (!sheet) {
      sheet = ss.insertSheet(sheetName);
      sheet.appendRow([
        'Timestamp (IST)',
        'Full Name',
        'Phone',
        'Email',
        'Preferred Mode',
        'Preferred Time Slot',
        'Priority Areas',
        'Age',
        'City Tier',
        'Income Mode',
        'Inherited Income',
        'Children',
        'Readiness Score',
        'Term Cover Gap (INR)',
        'Health Cover Gap (INR)',
        'Future Education Cost (INR)',
        'Retirement Corpus Gap (INR)',
        'Below 50% Income Age (Nominal)',
        'Below 50% Income Age (Real)',
        'Corpus Exhaustion Age',
      ]);
    }

    var summary = payload.summary || {};
    var priorities = Array.isArray(payload.priorityAreas)
      ? payload.priorityAreas.slice(0, 8).map(function (p) { return cleanText(p, 50); }).join(', ')
      : '';

    var timestampIst = Utilities.formatDate(new Date(), 'Asia/Kolkata', 'yyyy-MM-dd HH:mm:ss');

    // 6. Append sanitized row (formula-injection safe)
    sheet.appendRow([
      timestampIst,
      sanitizeCell(fullName),
      sanitizeCell(phone),
      sanitizeCell(email),
      sanitizeCell(preferredMode),
      sanitizeCell(preferredTimeSlot),
      sanitizeCell(priorities),
      Number(summary.currentAge || 0),
      sanitizeCell(cleanText(summary.cityTier, 20)),
      sanitizeCell(cleanText(summary.incomeMode, 20)),
      summary.hasInheritedIncome ? 'Yes' : 'No',
      Number(summary.childrenCount || 0),
      Number(summary.readinessScore || 0),
      Math.round(Number(summary.termCoverGap || 0)),
      Math.round(Number(summary.healthCoverGap || 0)),
      Math.round(Number(summary.totalEducationFutureCost || 0)),
      Math.round(Number(summary.retirementCorpusGap || 0)),
      summary.incomeBelowHalfNominalAge != null ? Number(summary.incomeBelowHalfNominalAge) : 'N/A',
      summary.incomeBelowHalfRealAge != null ? Number(summary.incomeBelowHalfRealAge) : 'N/A',
      summary.corpusExhaustionAge != null ? Number(summary.corpusExhaustionAge) : 'Lasts till 85+',
    ]);

    // 7. Send instant email notification to advisor
    if (notifyEmail) {
      var subject = '[CSXplore Financial Lead] ' + fullName + ' (Score: ' + Number(summary.readinessScore || 0) + '/100)';
      var body = [
        'New Financial Self-Assessment 1:1 Consultation Request',
        '--------------------------------------------------',
        'Name: ' + fullName,
        'Phone / WhatsApp: ' + phone,
        'Email: ' + email,
        'Preferred Mode: ' + preferredMode + ' | Slot: ' + preferredTimeSlot,
        'Priority Topics: ' + (priorities || 'Not specified'),
        '',
        '--- High-Level Financial Gap Summary ---',
        'Age: ' + Number(summary.currentAge || 0) + ' | City Tier: ' + cleanText(summary.cityTier, 20),
        'Income Mode: ' + cleanText(summary.incomeMode, 20) + ' | Inherited Income: ' + (summary.hasInheritedIncome ? 'Yes' : 'No'),
        'Children: ' + Number(summary.childrenCount || 0),
        'Readiness Score: ' + Number(summary.readinessScore || 0) + '/100',
        'Term Life Cover Gap: INR ' + Math.round(Number(summary.termCoverGap || 0)).toLocaleString('en-IN'),
        'Health Cover Gap: INR ' + Math.round(Number(summary.healthCoverGap || 0)).toLocaleString('en-IN'),
        'Projected Education Cost: INR ' + Math.round(Number(summary.totalEducationFutureCost || 0)).toLocaleString('en-IN'),
        'Retirement Corpus Gap: INR ' + Math.round(Number(summary.retirementCorpusGap || 0)).toLocaleString('en-IN'),
        'Post-60 Income < 50% (Nominal Age): ' + (summary.incomeBelowHalfNominalAge != null ? summary.incomeBelowHalfNominalAge : 'None'),
        'Post-60 Income < 50% (Inflation-Adjusted Age): ' + (summary.incomeBelowHalfRealAge != null ? summary.incomeBelowHalfRealAge : 'None'),
        'Corpus Exhaustion Age: ' + (summary.corpusExhaustionAge != null ? summary.corpusExhaustionAge : 'Lasts beyond 85'),
      ].join('\n');

      MailApp.sendEmail({
        to: notifyEmail,
        subject: subject,
        body: body,
      });
    }

    return jsonResponse({
      ok: true,
      message: 'Thank you! Your detailed report is now unlocked and your 1:1 discussion request has been recorded.',
    });
  } catch (err) {
    return jsonResponse({
      ok: false,
      message: 'Unable to submit right now. Please try again shortly.',
    });
  }
}

function cleanText(val, maxLen) {
  if (val === null || val === undefined) return '';
  return String(val).replace(/[\r\n]+/g, ' ').trim().slice(0, maxLen);
}

/**
 * Neutralizes spreadsheet formula injection by prefixing cells that start with =, +, -, @, tab, or CR.
 */
function sanitizeCell(str) {
  if (!str) return '';
  var s = String(str);
  if (/^[=+\-@\t\r]/.test(s)) {
    return "'" + s;
  }
  return s;
}

function jsonResponse(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
