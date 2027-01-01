Attribute VB_Name = "InvoiceExportCleaner"
'==============================================================================
' InvoiceExportCleaner — fictional sample macro for the Fieldnote
' "Excel VBA Macro Fix or Build (One Macro)" service offer.
'
' WHAT IT DOES
'   CleanInvoiceExport reads the messy invoice export on "Raw Export", applies
'   the documented cleaning rules, writes the sorted result to "Clean Ledger"
'   and builds a monthly "Summary" with run KPIs. Raw Export is never modified.
'
'   RunSelfTests runs CleanInvoiceExport and checks the output against the
'   untouched "Expected Ledger" and "Expected Summary" sheets, then writes one
'   PASS/FAIL line per check to "Test Results".
'
' HOW TO RUN (desktop Excel for Windows or macOS)
'   1. Import this file: VBA editor > File > Import File...
'   2. Alt+F8 (Windows) or Option+F8 (Mac) > CleanInvoiceExport, or RunSelfTests.
'
' DESIGN NOTES
'   - No Select, Activate, Copy, Paste or cell-by-cell reads in the data loop.
'     Raw Export is read into a Variant array once and written back in one call.
'   - No external references, network calls, Shell calls or file access.
'   - All data is fictional sample data in the test workbook.
'==============================================================================
Option Explicit

' ---- Sheet names (edit here if you rename the sheets in your copy) ----------
Private Const SHEET_RAW As String = "Raw Export"
Private Const SHEET_LEDGER As String = "Clean Ledger"
Private Const SHEET_EXPECTED_LEDGER As String = "Expected Ledger"
Private Const SHEET_SUMMARY As String = "Summary"
Private Const SHEET_EXPECTED_SUMMARY As String = "Expected Summary"
Private Const SHEET_TESTS As String = "Test Results"

' ---- Layout constants (must match the test workbook) ------------------------
Private Const RAW_HEADER_ROW As Long = 4
Private Const RAW_FIRST_ROW As Long = 5
Private Const RAW_COL_COUNT As Long = 6

Private Const LEDGER_HEADER_ROW As Long = 4
Private Const LEDGER_FIRST_ROW As Long = 5
Private Const LEDGER_COL_COUNT As Long = 7

Private Const SUMMARY_HEADER_ROW As Long = 4
Private Const SUMMARY_FIRST_ROW As Long = 5
Private Const SUMMARY_COL_COUNT As Long = 7

Private Const TESTS_HEADER_ROW As Long = 4
Private Const TESTS_FIRST_ROW As Long = 5

' When True, CleanInvoiceExport skips its completion message box (used by RunSelfTests).
Private mSilent As Boolean

' =============================================================================
' ENTRY POINT 1 — CleanInvoiceExport
' Rebuilds Clean Ledger and Summary from Raw Export.
' =============================================================================
Public Sub CleanInvoiceExport()
    Dim wsRaw As Worksheet
    Dim wsLedger As Worksheet
    Dim wsSummary As Worksheet
    Dim rawData As Variant
    Dim lastRow As Long
    Dim rawRowsRead As Long
    Dim blankSkipped As Long
    Dim incompleteSkipped As Long
    Dim ledger() As Variant
    Dim ledgerCount As Long
    Dim seen As Collection
    Dim i As Long
    Dim sourceRow As Long
    Dim invoiceId As String
    Dim invoiceDate As Date
    Dim clientName As String
    Dim statusText As String
    Dim amountValue As Double
    Dim flagText As String
    Dim prevScreen As Boolean
    Dim prevEvents As Boolean
    Dim prevCalc As XlCalculation
    Dim errNum As Long
    Dim errDesc As String

    On Error GoTo Fail

    Set wsRaw = RequireSheet(SHEET_RAW)
    Set wsLedger = EnsureSheet(SHEET_LEDGER)
    Set wsSummary = EnsureSheet(SHEET_SUMMARY)

    ' Speed and stability: turn off screen updates, events and auto calculation
    ' while the macro writes the output sheets. Restored in CleanUp.
    prevScreen = Application.ScreenUpdating
    prevEvents = Application.EnableEvents
    prevCalc = Application.Calculation
    Application.ScreenUpdating = False
    Application.EnableEvents = False
    Application.Calculation = xlCalculationManual

    lastRow = LastUsedRow(wsRaw, RAW_COL_COUNT)
    If lastRow < RAW_FIRST_ROW Then
        MsgBox "Raw Export has no data rows below row " & RAW_FIRST_ROW & ".", vbExclamation, "CleanInvoiceExport"
        GoTo CleanUp
    End If

    rawRowsRead = lastRow - RAW_FIRST_ROW + 1
    rawData = wsRaw.Range(wsRaw.Cells(RAW_FIRST_ROW, 1), wsRaw.Cells(lastRow, RAW_COL_COUNT)).Value

    ' Size the ledger for the worst case (every raw row kept), then track how
    ' many rows are actually written in ledgerCount.
    ReDim ledger(1 To rawRowsRead, 1 To LEDGER_COL_COUNT)
    ledgerCount = 0
    Set seen = New Collection

    For i = 1 To rawRowsRead
        sourceRow = RAW_FIRST_ROW + i - 1

        If IsRowBlank(rawData, i, RAW_COL_COUNT) Then
            ' Rule 1: skip rows where every cell is blank; keep reading to the end.
            blankSkipped = blankSkipped + 1
        Else
            invoiceId = NormalizeId(rawData(i, 1))
            clientName = NormalizeClient(rawData(i, 3))
            statusText = NormalizeStatus(rawData(i, 4))
            amountValue = ParseAmount(rawData(i, 5))

            If Len(invoiceId) = 0 Or Len(clientName) = 0 Or Not TryParseInvoiceDate(rawData(i, 2), invoiceDate) Then
                ' Rule 2: skip incomplete rows (missing ID, client or parseable date).
                incompleteSkipped = incompleteSkipped + 1
            Else
                ' Rule 3: flag repeat Invoice IDs; the first row in raw order is OK.
                If CollectionHas(seen, invoiceId) Then
                    flagText = "Duplicate"
                Else
                    seen.Add invoiceId, invoiceId
                    flagText = "OK"
                End If

                ledgerCount = ledgerCount + 1
                ledger(ledgerCount, 1) = invoiceId
                ledger(ledgerCount, 2) = invoiceDate
                ledger(ledgerCount, 3) = clientName
                ledger(ledgerCount, 4) = statusText
                ledger(ledgerCount, 5) = amountValue
                ledger(ledgerCount, 6) = flagText
                ledger(ledgerCount, 7) = sourceRow
            End If
        End If
    Next i

    ' Rule 4: sort by invoice date, then invoice ID, then original row.
    If ledgerCount > 1 Then SortLedger ledger, ledgerCount

    WriteLedger wsLedger, ledger, ledgerCount
    WriteSummary wsSummary, ledger, ledgerCount, rawRowsRead, blankSkipped, incompleteSkipped

    Application.Calculation = prevCalc
    Application.EnableEvents = prevEvents
    Application.ScreenUpdating = prevScreen

    Application.StatusBar = False
    If Not mSilent Then
        MsgBox "CleanInvoiceExport finished." & vbCrLf & vbCrLf & _
               "Raw rows read: " & rawRowsRead & vbCrLf & _
               "Blank rows skipped: " & blankSkipped & vbCrLf & _
               "Incomplete rows skipped: " & incompleteSkipped & vbCrLf & _
               "Clean rows written: " & ledgerCount, vbInformation, "CleanInvoiceExport"
    End If
    Exit Sub

CleanUp:
    Application.Calculation = prevCalc
    Application.EnableEvents = prevEvents
    Application.ScreenUpdating = prevScreen
    If errNum <> 0 Then
        MsgBox "CleanInvoiceExport failed: " & errDesc, vbCritical, "CleanInvoiceExport"
    End If
    Exit Sub

Fail:
    errNum = Err.Number
    errDesc = Err.Description
    Resume CleanUp
End Sub

' =============================================================================
' ENTRY POINT 2 — RunSelfTests
' Runs CleanInvoiceExport and compares the output with the Expected sheets.
' Writes one PASS/FAIL line per check to Test Results.
' =============================================================================
Public Sub RunSelfTests()
    Dim wsRaw As Worksheet
    Dim wsLedger As Worksheet
    Dim wsExpectedLedger As Worksheet
    Dim wsSummary As Worksheet
    Dim wsExpectedSummary As Worksheet
    Dim wsTests As Worksheet
    Dim rawBefore As Variant
    Dim rawAfter As Variant
    Dim lastRaw As Long
    Dim expectedLedgerRows As Long
    Dim actualLedgerRows As Long
    Dim expectedSummaryRows As Long
    Dim actualSummaryRows As Long
    Dim mismatches As Long
    Dim dateMismatches As Long
    Dim rawChanged As Long
    Dim passed As Long
    Dim failed As Long
    Dim testRow As Long
    Dim prevScreen As Boolean
    Dim prevEvents As Boolean
    Dim prevCalc As XlCalculation
    Dim i As Long

    On Error GoTo Fail

    Set wsRaw = RequireSheet(SHEET_RAW)
    Set wsLedger = RequireSheet(SHEET_LEDGER)
    Set wsExpectedLedger = RequireSheet(SHEET_EXPECTED_LEDGER)
    Set wsSummary = RequireSheet(SHEET_SUMMARY)
    Set wsExpectedSummary = RequireSheet(SHEET_EXPECTED_SUMMARY)
    Set wsTests = RequireSheet(SHEET_TESTS)

    prevScreen = Application.ScreenUpdating
    prevEvents = Application.EnableEvents
    prevCalc = Application.Calculation

    ' Snapshot Raw Export so we can prove the macro did not change it.
    lastRaw = LastUsedRow(wsRaw, RAW_COL_COUNT)
    If lastRaw >= RAW_FIRST_ROW Then
        rawBefore = wsRaw.Range(wsRaw.Cells(RAW_FIRST_ROW, 1), wsRaw.Cells(lastRaw, RAW_COL_COUNT)).Value
    End If

    Application.ScreenUpdating = False
    Application.EnableEvents = False
    Application.Calculation = xlCalculationManual

    mSilent = True
    CleanInvoiceExport
    mSilent = False

    Application.Calculation = prevCalc
    Application.EnableEvents = prevEvents
    Application.ScreenUpdating = prevScreen

    ' Clear old results (keep the title rows and header row on Test Results).
    wsTests.Range(wsTests.Cells(TESTS_FIRST_ROW, 1), wsTests.Cells(wsTests.Rows.Count, 4)).ClearContents

    ' ---- Check 1: Clean Ledger row count -----------------------------------
    expectedLedgerRows = LastUsedRow(wsExpectedLedger, LEDGER_COL_COUNT) - LEDGER_FIRST_ROW + 1
    actualLedgerRows = LastUsedRow(wsLedger, LEDGER_COL_COUNT) - LEDGER_FIRST_ROW + 1
    If expectedLedgerRows < 0 Then expectedLedgerRows = 0
    If actualLedgerRows < 0 Then actualLedgerRows = 0
    testRow = TESTS_FIRST_ROW
    WriteTestResult wsTests, testRow, "Clean Ledger row count", CStr(expectedLedgerRows), CStr(actualLedgerRows), (expectedLedgerRows = actualLedgerRows)

    ' ---- Check 2: Clean Ledger cell values match Expected Ledger -----------
    mismatches = CompareTable(wsLedger, wsExpectedLedger, LEDGER_HEADER_ROW, LEDGER_COL_COUNT, dateMismatches)
    testRow = testRow + 1
    WriteTestResult wsTests, testRow, "Clean Ledger cell values match Expected Ledger", "0 mismatches", CStr(mismatches) & " mismatches", (mismatches = 0)

    ' ---- Check 3: Clean Ledger dates are real dates and match --------------
    dateMismatches = CountDateProblems(wsLedger, wsExpectedLedger)
    testRow = testRow + 1
    WriteTestResult wsTests, testRow, "Clean Ledger dates match Expected Ledger", "0 date mismatches", CStr(dateMismatches) & " date mismatches", (dateMismatches = 0)

    ' ---- Check 4: Summary table rows and totals match ----------------------
    expectedSummaryRows = SummaryTableEndRow(wsExpectedSummary)
    actualSummaryRows = SummaryTableEndRow(wsSummary)
    mismatches = CompareSummaryTable(wsSummary, wsExpectedSummary, expectedSummaryRows)
    testRow = testRow + 1
    WriteTestResult wsTests, testRow, "Summary row count and totals match Expected Summary", "rows " & expectedSummaryRows & ", 0 mismatches", "rows " & actualSummaryRows & ", " & CStr(mismatches) & " mismatches", (mismatches = 0 And actualSummaryRows = expectedSummaryRows)

    ' ---- Check 5: Run summary KPIs match -----------------------------------
    mismatches = CompareKpiBlock(wsSummary, wsExpectedSummary)
    testRow = testRow + 1
    WriteTestResult wsTests, testRow, "Summary Run summary KPIs match Expected Summary", "0 mismatches", CStr(mismatches) & " mismatches", (mismatches = 0)

    ' ---- Check 6: Raw Export unchanged -------------------------------------
    rawChanged = 0
    If Not IsEmpty(rawBefore) Then
        rawAfter = wsRaw.Range(wsRaw.Cells(RAW_FIRST_ROW, 1), wsRaw.Cells(lastRaw, RAW_COL_COUNT)).Value
        rawChanged = CountRawDifferences(rawBefore, rawAfter, lastRaw - RAW_FIRST_ROW + 1, RAW_COL_COUNT)
    End If
    testRow = testRow + 1
    WriteTestResult wsTests, testRow, "Raw Export unchanged", "0 changed cells", CStr(rawChanged) & " changed cells", (rawChanged = 0)

    ' ---- Summary message ----------------------------------------------------
    For i = TESTS_FIRST_ROW To testRow
        If wsTests.Cells(i, 4).Value = "PASS" Then passed = passed + 1 Else failed = failed + 1
    Next i

    If failed = 0 Then
        MsgBox "RunSelfTests: all " & passed & " checks PASSED.", vbInformation, "RunSelfTests"
    Else
        MsgBox "RunSelfTests: " & passed & " passed, " & failed & " FAILED. See the Test Results sheet.", vbExclamation, "RunSelfTests"
    End If
    Exit Sub

Fail:
    Application.Calculation = prevCalc
    Application.EnableEvents = prevEvents
    Application.ScreenUpdating = prevScreen
    MsgBox "RunSelfTests failed: " & Err.Description, vbCritical, "RunSelfTests"
End Sub

' =============================================================================
' SHEET HELPERS
' =============================================================================
Private Function RequireSheet(ByVal sheetName As String) As Worksheet
    On Error Resume Next
    Set RequireSheet = ThisWorkbook.Worksheets(sheetName)
    On Error GoTo 0
    If RequireSheet Is Nothing Then
        Err.Raise vbObjectError + 513, "InvoiceExportCleaner", "Missing required sheet: " & sheetName
    End If
End Function

Private Function EnsureSheet(ByVal sheetName As String) As Worksheet
    On Error Resume Next
    Set EnsureSheet = ThisWorkbook.Worksheets(sheetName)
    On Error GoTo 0
    If EnsureSheet Is Nothing Then
        Set EnsureSheet = ThisWorkbook.Worksheets.Add(After:=ThisWorkbook.Worksheets(ThisWorkbook.Worksheets.Count))
        EnsureSheet.Name = sheetName
    End If
End Function

' Returns the last row that has any content in columns 1..colCount.
Private Function LastUsedRow(ByVal ws As Worksheet, ByVal colCount As Long) As Long
    Dim c As Long
    Dim r As Long
    Dim maxRow As Long
    maxRow = 0
    For c = 1 To colCount
        r = ws.Cells(ws.Rows.Count, c).End(xlUp).Row
        If r > maxRow Then maxRow = r
    Next c
    LastUsedRow = maxRow
End Function

' =============================================================================
' CLEANING RULES
' =============================================================================
Private Function IsRowBlank(ByRef data As Variant, ByVal rowIdx As Long, ByVal colCount As Long) As Boolean
    Dim c As Long
    Dim v As Variant
    IsRowBlank = True
    For c = 1 To colCount
        v = data(rowIdx, c)
        If Not IsBlankValue(v) Then
            IsRowBlank = False
            Exit Function
        End If
    Next c
End Function

Private Function IsBlankValue(ByVal v As Variant) As Boolean
    If IsError(v) Then
        IsBlankValue = True
    ElseIf IsEmpty(v) Then
        IsBlankValue = True
    ElseIf IsNull(v) Then
        IsBlankValue = True
    ElseIf VarType(v) = vbString Then
        IsBlankValue = (Len(Trim$(v)) = 0)
    Else
        IsBlankValue = False
    End If
End Function

Private Function SafeText(ByVal v As Variant) As String
    If IsError(v) Then
        SafeText = ""
    ElseIf IsEmpty(v) Then
        SafeText = ""
    ElseIf IsNull(v) Then
        SafeText = ""
    ElseIf VarType(v) = vbString Then
        SafeText = CStr(v)
    Else
        SafeText = CStr(v)
    End If
End Function

' Invoice ID: trim and upper-case so "inv-1001 " and "INV-1001" match.
Private Function NormalizeId(ByVal v As Variant) As String
    NormalizeId = UCase$(Trim$(SafeText(v)))
End Function

' Client name: trim, collapse internal runs of spaces, title-case each word.
Private Function NormalizeClient(ByVal v As Variant) As String
    Dim s As String
    Dim parts() As String
    Dim i As Long
    Dim w As String
    Dim result As String

    s = Trim$(SafeText(v))
    Do While InStr(s, "  ") > 0
        s = Replace(s, "  ", " ")
    Loop
    If Len(s) = 0 Then
        NormalizeClient = ""
        Exit Function
    End If

    parts = Split(s, " ")
    For i = LBound(parts) To UBound(parts)
        w = parts(i)
        If Len(w) > 0 Then
            parts(i) = UCase$(Left$(w, 1)) & LCase$(Mid$(w, 2))
        End If
    Next i
    result = Join(parts, " ")
    NormalizeClient = result
End Function

' Status: trim, lower-case, map to Paid / Unpaid / Overdue; anything else -> Review.
Private Function NormalizeStatus(ByVal v As Variant) As String
    Dim s As String
    s = LCase$(Trim$(SafeText(v)))
    Select Case s
        Case "paid"
            NormalizeStatus = "Paid"
        Case "unpaid"
            NormalizeStatus = "Unpaid"
        Case "overdue"
            NormalizeStatus = "Overdue"
        Case Else
            NormalizeStatus = "Review"
    End Select
End Function

' Amount: numeric cells become a Double rounded half-up to 2 decimals.
' Blank or non-numeric cells become 0. Negative amounts (credits) are kept.
Private Function ParseAmount(ByVal v As Variant) As Double
    If IsError(v) Then
        ParseAmount = 0
    ElseIf IsEmpty(v) Then
        ParseAmount = 0
    ElseIf IsNumeric(v) Then
        ParseAmount = RoundMoney(CDbl(v))
    Else
        ParseAmount = 0
    End If
End Function

' Half-up rounding to cents (VBA's Round uses banker's rounding).
Private Function RoundMoney(ByVal x As Double) As Double
    If x >= 0 Then
        RoundMoney = Int(x * 100 + 0.5) / 100
    Else
        RoundMoney = -Int(Abs(x) * 100 + 0.5) / 100
    End If
End Function

' Accepts a real Excel date, an Excel serial date number, yyyy-mm-dd text or
' mm/dd/yyyy text. Returns True and a real Date when parsing succeeds.
Private Function TryParseInvoiceDate(ByVal v As Variant, ByRef outDate As Date) As Boolean
    Dim s As String
    Dim parts() As String
    Dim y As Long, m As Long, d As Long
    Dim dt As Date

    TryParseInvoiceDate = False
    If IsError(v) Or IsEmpty(v) Or IsNull(v) Then Exit Function

    If VarType(v) = vbDate Then
        dt = CDate(v)
        outDate = DateSerial(Year(dt), Month(dt), Day(dt))
        TryParseInvoiceDate = True
        Exit Function
    End If

    If IsNumeric(v) Then
        If CDbl(v) > 20000 And CDbl(v) < 80000 Then
            dt = DateSerial(1899, 12, 30) + CLng(v)
            outDate = DateSerial(Year(dt), Month(dt), Day(dt))
            TryParseInvoiceDate = True
        End If
        Exit Function
    End If

    s = Trim$(SafeText(v))
    If Len(s) = 0 Then Exit Function

    If s Like "####-##-##" Then
        parts = Split(s, "-")
        y = CLng(parts(0)): m = CLng(parts(1)): d = CLng(parts(2))
    ElseIf s Like "##/##/####" Then
        parts = Split(s, "/")
        m = CLng(parts(0)): d = CLng(parts(1)): y = CLng(parts(2))
    Else
        Exit Function
    End If

    If m < 1 Or m > 12 Or d < 1 Or d > 31 Then Exit Function
    dt = DateSerial(y, m, d)
    If Year(dt) <> y Or Month(dt) <> m Or Day(dt) <> d Then Exit Function
    outDate = dt
    TryParseInvoiceDate = True
End Function

Private Function CollectionHas(ByVal col As Collection, ByVal key As String) As Boolean
    On Error Resume Next
    Dim dummy As Variant
    dummy = col(key)
    CollectionHas = (Err.Number = 0)
    Err.Clear
    On Error GoTo 0
End Function

' =============================================================================
' SORTING — insertion sort on the in-memory ledger array
' Sort keys: Invoice Date (column 2), Invoice ID (column 1), Source Row (7).
' =============================================================================
Private Sub SortLedger(ByRef ledger() As Variant, ByVal count As Long)
    Dim i As Long
    Dim j As Long
    Dim tmp(1 To 7) As Variant
    Dim k As Long

    For i = 2 To count
        For k = 1 To 7
            tmp(k) = ledger(i, k)
        Next k
        j = i - 1
        Do While j >= 1
            If LedgerComesAfter(ledger, j, tmp) Then
                For k = 1 To 7
                    ledger(j + 1, k) = ledger(j, k)
                Next k
                j = j - 1
            Else
                Exit Do
            End If
        Loop
        For k = 1 To 7
            ledger(j + 1, k) = tmp(k)
        Next k
    Next i
End Sub

' True when ledger(j, ...) should sort after the candidate row tmp().
Private Function LedgerComesAfter(ByRef ledger() As Variant, ByVal j As Long, ByRef tmp() As Variant) As Boolean
    Dim dRow As Date
    Dim dTmp As Date
    dRow = CDate(ledger(j, 2))
    dTmp = CDate(tmp(2))
    If dRow > dTmp Then
        LedgerComesAfter = True
    ElseIf dRow < dTmp Then
        LedgerComesAfter = False
    ElseIf CStr(ledger(j, 1)) > CStr(tmp(1)) Then
        LedgerComesAfter = True
    ElseIf CStr(ledger(j, 1)) < CStr(tmp(1)) Then
        LedgerComesAfter = False
    Else
        LedgerComesAfter = (CLng(ledger(j, 7)) > CLng(tmp(7)))
    End If
End Function

' =============================================================================
' WRITING THE OUTPUT SHEETS
' =============================================================================
Private Sub WriteLedger(ByVal ws As Worksheet, ByRef ledger() As Variant, ByVal ledgerCount As Long)
    Dim headers As Variant
    Dim lastDataRow As Long
    Dim outArr() As Variant
    Dim r As Long
    Dim c As Long

    ws.Cells.Clear

    ws.Range(ws.Cells(1, 1), ws.Cells(1, LEDGER_COL_COUNT)).Merge
    ws.Cells(1, 1).Value = "Clean Ledger — macro output"
    With ws.Cells(1, 1)
        .Font.Bold = True
        .Font.Size = 14
        .Font.Color = RGB(255, 255, 255)
        .Interior.Color = RGB(15, 61, 58)
        .HorizontalAlignment = xlLeft
        .IndentLevel = 1
    End With
    ws.Rows(1).RowHeight = 28

    ws.Range(ws.Cells(2, 1), ws.Cells(2, LEDGER_COL_COUNT)).Merge
    ws.Cells(2, 1).Value = "Sorted by invoice date, then invoice ID. Flag = Duplicate rows are excluded from the Summary."
    With ws.Cells(2, 1)
        .Font.Italic = True
        .Font.Size = 10
        .Font.Color = RGB(100, 116, 139)
        .IndentLevel = 1
    End With

    headers = Array("Invoice ID", "Invoice Date", "Client", "Status", "Amount", "Flag", "Source Row")
    For c = 1 To LEDGER_COL_COUNT
        ws.Cells(LEDGER_HEADER_ROW, c).Value = headers(c - 1)
    Next c
    StyleHeaderRow ws, LEDGER_HEADER_ROW, LEDGER_COL_COUNT

    If ledgerCount > 0 Then
        lastDataRow = LEDGER_FIRST_ROW + ledgerCount - 1
        ' Write an exact-size array in one range assignment (ledger may be
        ' larger than ledgerCount because it was sized for the worst case).
        ReDim outArr(1 To ledgerCount, 1 To LEDGER_COL_COUNT)
        For r = 1 To ledgerCount
            For c = 1 To LEDGER_COL_COUNT
                outArr(r, c) = ledger(r, c)
            Next c
        Next r
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 1), ws.Cells(lastDataRow, LEDGER_COL_COUNT)).Value = outArr
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 1), ws.Cells(lastDataRow, LEDGER_COL_COUNT)).Borders.LineStyle = xlContinuous
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 1), ws.Cells(lastDataRow, LEDGER_COL_COUNT)).Borders.Color = RGB(228, 223, 213)
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 2), ws.Cells(lastDataRow, 2)).NumberFormat = "yyyy-mm-dd"
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 5), ws.Cells(lastDataRow, 5)).NumberFormat = "$#,##0.00"
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 7), ws.Cells(lastDataRow, 7)).NumberFormat = "0"
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 1), ws.Cells(lastDataRow, LEDGER_COL_COUNT)).Font.Name = "Calibri"
        ws.Range(ws.Cells(LEDGER_FIRST_ROW, 1), ws.Cells(lastDataRow, LEDGER_COL_COUNT)).Font.Size = 10.5
        ' Highlight Duplicate flags for quick review.
        For c = LEDGER_FIRST_ROW To lastDataRow
            If CStr(ws.Cells(c, 6).Value) = "Duplicate" Then
                ws.Cells(c, 6).Interior.Color = RGB(254, 243, 199)
                ws.Cells(c, 6).Font.Bold = True
                ws.Cells(c, 6).Font.Color = RGB(146, 64, 14)
            End If
        Next c
    End If

    ws.Columns(1).ColumnWidth = 14
    ws.Columns(2).ColumnWidth = 14
    ws.Columns(3).ColumnWidth = 26
    ws.Columns(4).ColumnWidth = 12
    ws.Columns(5).ColumnWidth = 13
    ws.Columns(6).ColumnWidth = 12
    ws.Columns(7).ColumnWidth = 12
    TryFreezePane ws, LEDGER_HEADER_ROW
End Sub

Private Sub WriteSummary(ByVal ws As Worksheet, ByRef ledger() As Variant, ByVal ledgerCount As Long, _
                         ByVal rawRowsRead As Long, ByVal blankSkipped As Long, ByVal incompleteSkipped As Long)
    Dim headers As Variant
    Dim monthKeys As Collection
    Dim monthCounts() As Long
    Dim monthInvoiced() As Double
    Dim monthPaid() As Double
    Dim monthUnpaid() As Double
    Dim monthOverdue() As Double
    Dim monthCount As Long
    Dim i As Long
    Dim m As Long
    Dim key As String
    Dim amount As Double
    Dim statusText As String
    Dim flagText As String
    Dim dt As Date
    Dim rowIdx As Long
    Dim totalInvoices As Long
    Dim totalInvoiced As Double
    Dim totalPaid As Double
    Dim totalUnpaid As Double
    Dim totalOverdue As Double
    Dim totalOutstanding As Double
    Dim duplicates As Long
    Dim kpiStart As Long
    Dim kpiLabels As Variant
    Dim kpiValues As Variant
    Dim k As Long
    Dim c As Long
    Dim wsRange As Range

    ws.Cells.Clear

    ws.Range(ws.Cells(1, 1), ws.Cells(1, SUMMARY_COL_COUNT)).Merge
    ws.Cells(1, 1).Value = "Invoice Summary — macro output"
    With ws.Cells(1, 1)
        .Font.Bold = True
        .Font.Size = 14
        .Font.Color = RGB(255, 255, 255)
        .Interior.Color = RGB(15, 61, 58)
        .HorizontalAlignment = xlLeft
        .IndentLevel = 1
    End With
    ws.Rows(1).RowHeight = 28

    ws.Range(ws.Cells(2, 1), ws.Cells(2, SUMMARY_COL_COUNT)).Merge
    ws.Cells(2, 1).Value = "Monthly totals exclude Flag = Duplicate rows. Outstanding = Total Unpaid + Total Overdue."
    With ws.Cells(2, 1)
        .Font.Italic = True
        .Font.Size = 10
        .Font.Color = RGB(100, 116, 139)
        .IndentLevel = 1
    End With

    headers = Array("Month", "Invoices", "Total Invoiced", "Total Paid", "Total Unpaid", "Total Overdue", "Outstanding")
    For c = 1 To SUMMARY_COL_COUNT
        ws.Cells(SUMMARY_HEADER_ROW, c).Value = headers(c - 1)
    Next c
    StyleHeaderRow ws, SUMMARY_HEADER_ROW, SUMMARY_COL_COUNT

    ' Accumulate by month. The ledger is sorted by date, so new months appear in
    ' ascending order; no second sort is needed.
    ReDim monthCounts(1 To ledgerCount + 1)
    ReDim monthInvoiced(1 To ledgerCount + 1)
    ReDim monthPaid(1 To ledgerCount + 1)
    ReDim monthUnpaid(1 To ledgerCount + 1)
    ReDim monthOverdue(1 To ledgerCount + 1)
    Set monthKeys = New Collection
    monthCount = 0

    For i = 1 To ledgerCount
        flagText = CStr(ledger(i, 6))
        If flagText = "Duplicate" Then
            duplicates = duplicates + 1
        Else
            dt = CDate(ledger(i, 2))
            key = Year(dt) & "-" & Right$("0" & Month(dt), 2)
            If monthCount = 0 Then
                monthCount = 1
                monthKeys.Add key, key
            ElseIf key <> monthKeys(monthCount) Then
                monthCount = monthCount + 1
                monthKeys.Add key, key
            End If

            amount = CDbl(ledger(i, 5))
            statusText = CStr(ledger(i, 4))
            monthCounts(monthCount) = monthCounts(monthCount) + 1
            monthInvoiced(monthCount) = monthInvoiced(monthCount) + amount
            Select Case statusText
                Case "Paid"
                    monthPaid(monthCount) = monthPaid(monthCount) + amount
                Case "Unpaid"
                    monthUnpaid(monthCount) = monthUnpaid(monthCount) + amount
                Case "Overdue"
                    monthOverdue(monthCount) = monthOverdue(monthCount) + amount
            End Select
        End If
    Next i

    rowIdx = SUMMARY_FIRST_ROW
    For m = 1 To monthCount
        ws.Cells(rowIdx, 1).Value = monthKeys(m)
        ws.Cells(rowIdx, 2).Value = monthCounts(m)
        ws.Cells(rowIdx, 3).Value = RoundMoney(monthInvoiced(m))
        ws.Cells(rowIdx, 4).Value = RoundMoney(monthPaid(m))
        ws.Cells(rowIdx, 5).Value = RoundMoney(monthUnpaid(m))
        ws.Cells(rowIdx, 6).Value = RoundMoney(monthOverdue(m))
        ws.Cells(rowIdx, 7).Value = RoundMoney(monthUnpaid(m) + monthOverdue(m))
        totalInvoices = totalInvoices + monthCounts(m)
        totalInvoiced = totalInvoiced + monthInvoiced(m)
        totalPaid = totalPaid + monthPaid(m)
        totalUnpaid = totalUnpaid + monthUnpaid(m)
        totalOverdue = totalOverdue + monthOverdue(m)
        rowIdx = rowIdx + 1
    Next m

    totalInvoiced = RoundMoney(totalInvoiced)
    totalPaid = RoundMoney(totalPaid)
    totalUnpaid = RoundMoney(totalUnpaid)
    totalOverdue = RoundMoney(totalOverdue)
    totalOutstanding = RoundMoney(totalUnpaid + totalOverdue)

    ' Total row
    ws.Cells(rowIdx, 1).Value = "Total"
    ws.Cells(rowIdx, 2).Value = totalInvoices
    ws.Cells(rowIdx, 3).Value = totalInvoiced
    ws.Cells(rowIdx, 4).Value = totalPaid
    ws.Cells(rowIdx, 5).Value = totalUnpaid
    ws.Cells(rowIdx, 6).Value = totalOverdue
    ws.Cells(rowIdx, 7).Value = totalOutstanding
    With ws.Range(ws.Cells(rowIdx, 1), ws.Cells(rowIdx, SUMMARY_COL_COUNT))
        .Interior.Color = RGB(15, 61, 58)
        .Font.Color = RGB(255, 255, 255)
        .Font.Bold = True
        .Borders.LineStyle = xlContinuous
        .Borders.Color = RGB(228, 223, 213)
    End With
    ws.Range(ws.Cells(SUMMARY_FIRST_ROW, 2), ws.Cells(rowIdx, 2)).NumberFormat = "0"
    ws.Range(ws.Cells(SUMMARY_FIRST_ROW, 3), ws.Cells(rowIdx, 7)).NumberFormat = "$#,##0.00"
    Set wsRange = ws.Range(ws.Cells(SUMMARY_FIRST_ROW, 1), ws.Cells(rowIdx, SUMMARY_COL_COUNT))
    wsRange.Borders.LineStyle = xlContinuous
    wsRange.Borders.Color = RGB(228, 223, 213)
    wsRange.Font.Name = "Calibri"
    wsRange.Font.Size = 10.5

    ' Run summary block
    kpiStart = rowIdx + 2
    ws.Range(ws.Cells(kpiStart, 1), ws.Cells(kpiStart, SUMMARY_COL_COUNT)).Merge
    ws.Cells(kpiStart, 1).Value = "Run summary"
    With ws.Cells(kpiStart, 1)
        .Font.Bold = True
        .Font.Color = RGB(255, 255, 255)
        .Interior.Color = RGB(15, 118, 110)
        .IndentLevel = 1
    End With
    ws.Rows(kpiStart).RowHeight = 20

    kpiLabels = Array("Raw rows read", "Blank rows skipped", "Incomplete rows skipped", "Clean rows written", _
                      "Duplicates flagged", "Months covered", "Total invoiced", "Total paid", "Total outstanding")
    kpiValues = Array(rawRowsRead, blankSkipped, incompleteSkipped, ledgerCount, duplicates, monthCount, _
                      totalInvoiced, totalPaid, totalOutstanding)

    For k = 0 To UBound(kpiLabels)
        ws.Cells(kpiStart + 1 + k, 1).Value = kpiLabels(k)
        ws.Cells(kpiStart + 1 + k, 2).Value = kpiValues(k)
        ws.Cells(kpiStart + 1 + k, 1).Font.Bold = True
        ws.Cells(kpiStart + 1 + k, 1).Interior.Color = RGB(247, 244, 239)
        ws.Cells(kpiStart + 1 + k, 1).IndentLevel = 1
        ws.Cells(kpiStart + 1 + k, 2).HorizontalAlignment = xlCenter
        ws.Cells(kpiStart + 1 + k, 1).Borders.LineStyle = xlContinuous
        ws.Cells(kpiStart + 1 + k, 2).Borders.LineStyle = xlContinuous
        If k >= 6 Then
            ws.Cells(kpiStart + 1 + k, 2).NumberFormat = "$#,##0.00"
        Else
            ws.Cells(kpiStart + 1 + k, 2).NumberFormat = "0"
        End If
    Next k

    ws.Columns(1).ColumnWidth = 26
    ws.Columns(2).ColumnWidth = 12
    ws.Columns(3).ColumnWidth = 15
    ws.Columns(4).ColumnWidth = 14
    ws.Columns(5).ColumnWidth = 14
    ws.Columns(6).ColumnWidth = 14
    ws.Columns(7).ColumnWidth = 14
    TryFreezePane ws, SUMMARY_HEADER_ROW
End Sub

Private Sub StyleHeaderRow(ByVal ws As Worksheet, ByVal rowNum As Long, ByVal colCount As Long)
    With ws.Range(ws.Cells(rowNum, 1), ws.Cells(rowNum, colCount))
        .Font.Bold = True
        .Font.Color = RGB(255, 255, 255)
        .Font.Name = "Calibri"
        .Font.Size = 10.5
        .Interior.Color = RGB(31, 41, 55)
        .Borders.LineStyle = xlContinuous
        .Borders.Color = RGB(228, 223, 213)
    End With
    ws.Rows(rowNum).RowHeight = 24
End Sub

Private Sub TryFreezePane(ByVal ws As Worksheet, ByVal headerRow As Long)
    On Error Resume Next
    ws.Activate
    ActiveWindow.SplitRow = headerRow
    ActiveWindow.FreezePanes = True
    On Error GoTo 0
End Sub

' =============================================================================
' SELF-TEST HELPERS
' =============================================================================
Private Sub WriteTestResult(ByVal ws As Worksheet, ByVal rowNum As Long, ByVal checkName As String, _
                            ByVal expectedText As String, ByVal actualText As String, ByVal passed As Boolean)
    ws.Cells(rowNum, 1).Value = checkName
    ws.Cells(rowNum, 2).Value = expectedText
    ws.Cells(rowNum, 3).Value = actualText
    ws.Cells(rowNum, 4).Value = IIf(passed, "PASS", "FAIL")
    With ws.Range(ws.Cells(rowNum, 1), ws.Cells(rowNum, 4))
        .Borders.LineStyle = xlContinuous
        .Borders.Color = RGB(228, 223, 213)
        .Font.Name = "Calibri"
        .Font.Size = 10.5
        .WrapText = True
    End With
    If passed Then
        ws.Cells(rowNum, 4).Interior.Color = RGB(209, 250, 229)
        ws.Cells(rowNum, 4).Font.Color = RGB(6, 95, 70)
    Else
        ws.Cells(rowNum, 4).Interior.Color = RGB(254, 226, 226)
        ws.Cells(rowNum, 4).Font.Color = RGB(153, 27, 27)
    End If
    ws.Cells(rowNum, 4).Font.Bold = True
    ws.Cells(rowNum, 4).HorizontalAlignment = xlCenter
End Sub

' Compares two sheets from headerRow through the last used row in colCount
' columns. Dates are compared as dates; numbers with a 0.005 tolerance; text
' exactly after trimming. dateMismatches counts date-cell differences only.
Private Function CompareTable(ByVal wsActual As Worksheet, ByVal wsExpected As Worksheet, _
                              ByVal headerRow As Long, ByVal colCount As Long, _
                              ByRef dateMismatches As Long) As Long
    Dim lastActual As Long
    Dim lastExpected As Long
    Dim lastRow As Long
    Dim r As Long
    Dim c As Long
    Dim va As Variant
    Dim ve As Variant
    Dim diffs As Long

    dateMismatches = 0
    lastActual = LastUsedRow(wsActual, colCount)
    lastExpected = LastUsedRow(wsExpected, colCount)
    lastRow = lastActual
    If lastExpected > lastRow Then lastRow = lastExpected

    For r = headerRow To lastRow
        For c = 1 To colCount
            va = wsActual.Cells(r, c).Value
            ve = wsExpected.Cells(r, c).Value
            If CellsDiffer(va, ve, (r >= LEDGER_FIRST_ROW And c = 2)) Then
                diffs = diffs + 1
                If r >= LEDGER_FIRST_ROW And c = 2 Then dateMismatches = dateMismatches + 1
            End If
        Next c
    Next r
    CompareTable = diffs
End Function

' Returns the last row of the monthly summary table (the Total row).
Private Function SummaryTableEndRow(ByVal ws As Worksheet) As Long
    Dim r As Long
    Dim last As Long
    last = LastUsedRow(ws, SUMMARY_COL_COUNT)
    SummaryTableEndRow = SUMMARY_HEADER_ROW
    For r = SUMMARY_FIRST_ROW To last
        If CStr(ws.Cells(r, 1).Value) = "Total" Then
            SummaryTableEndRow = r
            Exit Function
        End If
        If CStr(ws.Cells(r, 1).Value) = "Run summary" Then Exit Function
    Next r
End Function

Private Function CountDateProblems(ByVal wsActual As Worksheet, ByVal wsExpected As Worksheet) As Long
    Dim r As Long
    Dim last As Long
    Dim diffs As Long
    Dim da As Date
    Dim de As Date
    last = LastUsedRow(wsExpected, LEDGER_COL_COUNT)
    For r = LEDGER_FIRST_ROW To last
        If VarType(wsActual.Cells(r, 2).Value) <> vbDate Then
            diffs = diffs + 1
        ElseIf Not TryParseInvoiceDate(wsExpected.Cells(r, 2).Value, de) Then
            diffs = diffs + 1
        Else
            da = CDate(wsActual.Cells(r, 2).Value)
            If DateSerial(Year(da), Month(da), Day(da)) <> de Then diffs = diffs + 1
        End If
    Next r
    CountDateProblems = diffs
End Function

' Compares the monthly summary table rows (header through Total).
Private Function CompareSummaryTable(ByVal wsActual As Worksheet, ByVal wsExpected As Worksheet, ByVal expectedEndRow As Long) As Long
    Dim r As Long
    Dim c As Long
    Dim diffs As Long
    For r = SUMMARY_HEADER_ROW To expectedEndRow
        For c = 1 To SUMMARY_COL_COUNT
            If CellsDiffer(wsActual.Cells(r, c).Value, wsExpected.Cells(r, c).Value, False) Then diffs = diffs + 1
        Next c
    Next r
    CompareSummaryTable = diffs
End Function

' Compares the Run summary label/value pairs (column A label, column B value).
Private Function CompareKpiBlock(ByVal wsActual As Worksheet, ByVal wsExpected As Worksheet) As Long
    Dim r As Long
    Dim last As Long
    Dim diffs As Long
    Dim label As String
    last = LastUsedRow(wsExpected, 2)
    For r = SUMMARY_HEADER_ROW To last
        label = CStr(wsExpected.Cells(r, 1).Value)
        If label = "Raw rows read" Or label = "Blank rows skipped" Or label = "Incomplete rows skipped" _
           Or label = "Clean rows written" Or label = "Duplicates flagged" Or label = "Months covered" _
           Or label = "Total invoiced" Or label = "Total paid" Or label = "Total outstanding" Then
            If CStr(wsActual.Cells(r, 1).Value) <> label Then diffs = diffs + 1
            If CellsDiffer(wsActual.Cells(r, 2).Value, wsExpected.Cells(r, 2).Value, False) Then diffs = diffs + 1
        End If
    Next r
    CompareKpiBlock = diffs
End Function

Private Function CountRawDifferences(ByRef before As Variant, ByRef after As Variant, ByVal rows As Long, ByVal cols As Long) As Long
    Dim r As Long
    Dim c As Long
    Dim diffs As Long
    For r = 1 To rows
        For c = 1 To cols
            If CellsDiffer(before(r, c), after(r, c), False) Then diffs = diffs + 1
        Next c
    Next r
    CountRawDifferences = diffs
End Function

' Returns True when two cell values differ. Dates compare by day; numbers with
' a 0.005 tolerance; text exactly after trimming; blank vs blank is equal.
Private Function CellsDiffer(ByVal a As Variant, ByVal b As Variant, ByVal bothDates As Boolean) As Boolean
    Dim da As Date
    Dim db As Date

    CellsDiffer = False
    If IsBlankValue(a) And IsBlankValue(b) Then Exit Function
    If IsBlankValue(a) <> IsBlankValue(b) Then
        CellsDiffer = True
        Exit Function
    End If

    If bothDates Then
        ' A real Excel date cell is required on both sides (text dates differ).
        If VarType(a) <> vbDate Or VarType(b) <> vbDate Then
            CellsDiffer = True
        Else
            da = CDate(a): db = CDate(b)
            CellsDiffer = (DateSerial(Year(da), Month(da), Day(da)) <> DateSerial(Year(db), Month(db), Day(db)))
        End If
        Exit Function
    End If

    If IsNumeric(a) And IsNumeric(b) Then
        CellsDiffer = (Abs(CDbl(a) - CDbl(b)) > 0.005)
    ElseIf VarType(a) = vbDate And VarType(b) = vbDate Then
        CellsDiffer = (CDate(a) <> CDate(b))
    Else
        CellsDiffer = (Trim$(SafeText(a)) <> Trim$(SafeText(b)))
    End If
End Function
