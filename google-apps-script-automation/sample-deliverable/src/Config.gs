/**
 * Inquiry Router — configuration defaults (sample deliverable).
 *
 * Values in the "Config" tab of the spreadsheet override these defaults.
 * All email addresses, names and IDs in this sample are fictional sample data.
 */
var DEFAULTS = {
  fieldName: "Name",
  fieldEmail: "Email",
  fieldType: "Inquiry Type",
  fieldSubject: "Subject",
  fieldMessage: "Message",
  responseSheetName: "Form Responses 1",
  defaultOwner: "hello@cedarandclay.example",
  digestRecipient: "owner@cedarandclay.example",
  replyToEmail: "hello@cedarandclay.example",
  senderName: "Cedar & Clay Studio (sample)",
  sendAcknowledgement: "TRUE",
  sendOwnerNotification: "TRUE",
  dryRun: "FALSE",
  duplicateWindowMinutes: "10",
  staleFollowUpHours: "48",
  batchSize: "20",
  maxAttempts: "5",
  minRemainingQuota: "25",
  digestHour: "8",
  timezone: "America/Los_Angeles"
};

var SHEET_NAMES = {
  config: "Config",
  routing: "Routing",
  log: "Log",
  queue: "Email Queue",
  defaultInbox: "Inbox"
};

var INQUIRY_HEADERS = [
  "Received At",
  "Inquiry ID",
  "Name",
  "Email",
  "Inquiry Type",
  "Subject",
  "Message",
  "Status",
  "Owner",
  "Ack Sent",
  "Notes"
];

var HEADERS = {
  "Config": ["Key", "Value", "Notes"],
  "Routing": ["Inquiry Type", "Destination Tab", "Owner Email", "Active"],
  "Inbox": INQUIRY_HEADERS,
  "New Orders": INQUIRY_HEADERS,
  "Wholesale": INQUIRY_HEADERS,
  "Workshops": INQUIRY_HEADERS,
  "Log": ["Timestamp", "Level", "Event", "Inquiry ID", "Message"],
  "Email Queue": ["Created At", "Inquiry ID", "Kind", "Recipient", "Subject", "Body", "Status", "Attempts", "Last Attempt", "Last Error"]
};

var STATUS_VALUES = ["New", "In Progress", "Waiting on Client", "Needs Review", "Closed"];

var CONFIG_NOTES = {
  fieldName: "Exact question title of the name field on the Google Form",
  fieldEmail: "Exact question title of the email field on the Google Form",
  fieldType: "Exact question title of the inquiry type dropdown",
  fieldSubject: "Exact question title of the subject field",
  fieldMessage: "Exact question title of the message field",
  responseSheetName: "Tab where Google Form responses land (used only if namedValues is missing)",
  defaultOwner: "Fallback owner when no routing row matches",
  digestRecipient: "Who receives the daily digest email",
  replyToEmail: "Reply-To address on outgoing emails",
  senderName: "Display name on outgoing emails",
  sendAcknowledgement: "TRUE to send the submitter a confirmation email",
  sendOwnerNotification: "TRUE to notify the routing owner of each new inquiry",
  dryRun: "TRUE to log emails without sending them (safe setup test)",
  duplicateWindowMinutes: "Ignore a repeat email + subject inside this many minutes",
  staleFollowUpHours: "Open inquiries older than this are listed as needing follow-up",
  batchSize: "Maximum queue emails processed per retry run",
  maxAttempts: "Retry attempts before a queued email is marked Failed",
  minRemainingQuota: "Stop sending when MailApp remaining quota falls below this",
  digestHour: "Hour (0-23) for the daily digest trigger in the configured timezone",
  timezone: "IANA timezone used for IDs, dates and the digest trigger"
};

var DEFAULT_ROUTING = [
  ["Custom Order", "New Orders", "orders@cedarandclay.example", "TRUE"],
  ["Wholesale", "Wholesale", "wholesale@cedarandclay.example", "TRUE"],
  ["Workshop", "Workshops", "studio@cedarandclay.example", "TRUE"],
  ["General Question", "Inbox", "hello@cedarandclay.example", "TRUE"],
  ["(Default)", "Inbox", "hello@cedarandclay.example", "TRUE"]
];
