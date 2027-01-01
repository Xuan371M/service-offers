# Security and macro-enable instructions

**Applies to:** the sample workbook `invoice-cleaner-test-workbook.xlsx` and the module `invoice-export-cleaner.bas` — and to every macro delivered through the Excel VBA Macro Fix or Build service.

## What the macro does and does not do

**The module does:**

- Reads cell values from the `Raw Export` sheet into memory.
- Writes the cleaned table to `Clean Ledger` and the monthly table plus KPIs to `Summary`.
- Writes PASS/FAIL lines to `Test Results` when `RunSelfTests` is run.
- Adjusts Excel's own display settings (`ScreenUpdating`, `EnableEvents`, `Calculation`) while it runs and restores them afterwards.

**The module does not:**

- Open, create, read or delete files on disk.
- Call `Shell`, `CreateObject("WScript.Shell")`, URLs, web services, APIs, email or any network resource.
- Use external references, add-ins, DLLs, ActiveX controls or third-party libraries.
- Modify `Raw Export`, other sheets, other workbooks, the clipboard, or Excel's ribbon/settings.
- Contain obfuscated code, `Auto_Open`, `Workbook_Open`, or event handlers that run on their own. It only runs when you choose `CleanInvoiceExport` or `RunSelfTests` from the macro list.
- Collect or transmit any data.

You can review every line: the module is plain text (`.bas`) and every procedure has comments explaining its purpose.

## Before you enable macros

1. **Confirm where the file came from.** Only enable macros in a workbook you requested or received from someone you trust. Keep the original delivery email or shared link.
2. **Scan the file** with your organization's antivirus or endpoint tool if you have one.
3. **Unblock the file** if it came from the internet (Windows marks downloaded files as coming from the internet). In File Explorer: right-click the file → **Properties** → tick **Unblock** → **Apply** → **OK**. On macOS, Gatekeeper may ask you to confirm opening a file from the internet.
4. **Keep a backup copy** of the workbook before running any macro. Excel's Undo does not reverse macro changes.
5. **Review the code** in the VBA editor if you want to see exactly what runs: Alt+F11 (Windows) or Option+F11 (Mac), then open the `InvoiceExportCleaner` module.

## Enable macros for this workbook only (recommended)

### Windows — Microsoft Excel

1. Open the workbook. If a yellow security bar appears, click **Enable Content**.
2. If no bar appears, or macros are blocked by policy, go to **File → Options → Trust Center → Trust Center Settings → Macro Settings**.
3. Choose **Disable all macros with notification** (the recommended default), then click **OK** and reopen the workbook; click **Enable Content** when prompted.
4. To trust just this folder instead of clicking every time: **Trust Center → Trusted Locations → Add new location** and select the folder that holds the workbook (only if you control that folder).
5. Do **not** select "Enable all macros" unless your IT team requires it.

### macOS — Microsoft Excel

1. Open the workbook. If prompted that macros are disabled, choose **Enable Macros**.
2. If no prompt appears: **Excel → Preferences → Security → Macro Security** (wording varies slightly by version).
3. Choose **Disable all macros with notification** and reopen the workbook; click **Enable Content** when prompted.
4. If your organization blocks macros by policy and the buttons are greyed out, ask IT to allow the signed/approved workbook or to run it on a managed machine.

### Managed or work computers

Many organizations disable VBA by group policy. If you cannot enable macros:

- Ask IT to approve the workbook or run it on an approved machine.
- Or ask for a **macro-free version**: the same rules can be built with formulas and Power Query where the source is a CSV export, though some cleaning steps are easier as a macro. This is quoted as a separate scope.

## Importing the module into the workbook

1. Open the workbook in desktop Excel and enable macros.
2. Press **Alt+F11** (Windows) or **Option+F11** (Mac) to open the VBA editor.
3. **File → Import File…** and select `invoice-export-cleaner.bas`. The module `InvoiceExportCleaner` appears in the Project pane under the workbook.
4. Close the editor. Press **Alt+F8** (Windows) or **Option+F8** (Mac), select `CleanInvoiceExport` or `RunSelfTests`, and click **Run**.
5. Save a copy as **Excel Macro-Enabled Workbook (`.xlsm`)** if you want the macro to stay in the file. The shipped `.xlsx` is macro-free.

## Running the sample without macros

The sample workbook ships with the expected output already filled in on `Clean Ledger` and `Summary`. You can read every sheet, the `Before vs After` table and the `Read Me` without enabling anything. The macro is only needed to rebuild the outputs from `Raw Export` and to run `RunSelfTests`.

## If something looks wrong

- **"Macros have been disabled" banner** — click **Enable Content** for this file, or follow the Trust Center steps above.
- **Macro list is empty** — the `.bas` module was not imported yet; repeat the import steps.
- **"Missing required sheet" error** — a sheet was renamed or deleted; rename it back to the exact names in the module's constants (`Raw Export`, `Clean Ledger`, `Summary`, `Expected Ledger`, `Expected Summary`, `Test Results`).
- **Unexpected results after editing the sample** — close without saving, reopen the original file, and run `RunSelfTests` to confirm the shipped sample passes 6 of 6 checks.
- **Security warning from IT** — share `invoice-export-cleaner.bas` and this document; the module uses no network, file or Shell calls and can be reviewed line by line.

## What we never ask for

We never ask for your Excel password, Microsoft account password, two-factor codes, remote access to your computer, or permission to disable security settings globally. If a macro vendor asks for any of those, treat it as a red flag.
