sap.ui.define([
    "sap/ui/core/mvc/Controller",
    "sap/ui/model/odata/ODataModel",
    "sap/ui/model/Filter",
    "sap/ui/model/FilterOperator",
    "sap/m/MessageToast",
    "sap/m/MessageBox",
    "sap/ui/core/Fragment",
    './xlsx/xlsx.bundle'
], function (Controller, ODataModel, Filter, FilterOperator, MessageToast, MessageBox, Fragment, styleXLSXjs) {
    'use strict';

    return {
        ExportEx: function (oEvent) {
            this.exportExcel()
        },
        onExit: function () {
            this.busyDialog
                ? (this.busyDialog.destroy(), (this.busyDialog = undefined))
                : null;
        },
        convertExcelColCharacter: function (index) {
            var result = '';
            do {
                result = (index % 26 + 10).toString(36) + result;
                index = Math.floor(index / 26) - 1;
            } while (index >= 0)
            return result.toUpperCase();
        },
        appendStyleMergeCell: function (_style, arr) {
            let arrReturn = [];
            arr.forEach(value => {
                let _row = value.s.r + 1
                while (_row <= value.e.r + 1) {
                    let _cell = value.s.c
                    while (_cell < value.e.c + 1) {
                        arrReturn.push(
                            {
                                cell: `${this.convertExcelColCharacter(_cell)}${_row}`,
                                style: _style
                            }
                        )
                        _cell += 1
                    }
                    _row += 1
                }
            });
            return arrReturn;
        },
        calculateDefectPoint: function (_text) {
            let value = 0;
            if (_text) {
                let _string = '';
                _string = _text
                _string.trim();
                if (_string == "Critical defect") {
                    value = 10;
                } else if (_string == "Major defect") {
                    value = 5;
                } else if (_string == "Minor defect") {
                    value = 1;
                }
            }
            return value;
        },
        getInsLotFromPath: function (string) {
            var index = string.indexOf("InspectionLot='") + 15
            string = string.substring(index, string.length);
            index = string.indexOf("'")
            return string.substring(0, index);
        },
        exportExcel: function () {
            /* popup dialog screen wait for process conplete */
            var lv_close

            if (!this.busyDialog) {
                Fragment.load({ id: "busyFragment", name: "zqm01insresult.ext.controller.fragment.busy", type: "XML", controller: this }).then((oDialog) => {
                    this.busyDialog = oDialog
                    this.busyDialog.open()
                    lv_close = oDialog
                }).catch(error => {
                    MessageBox.error(error)
                    console.log(error)
                });
            } else {
                this.busyDialog.open()
                lv_close = this.busyDialog
            }
            /* popup dialog screen wait for process conplete */

            let aContexts = this.extensionAPI.getSelectedContexts();
            console.log("aContexts", aContexts);
            let listInsLot = []
            aContexts.forEach(element => {
                listInsLot.push({
                    "key": this.getInsLotFromPath(element.getPath()),
                    "model": element.getModel()
                })
            })
            listInsLot = listInsLot.filter((value, index, self) =>
                index === self.findIndex((t) => (
                    t.key === value.key
                ))
            )

            let listOfPromisesHead = []
            let listOfPromisesMIC = []
            let listOfPromisesDefect = []
            let listOfPromisesValue = []

            listInsLot.forEach(element => {
                var newPath = `/InsResultRoot(InspectionLot='${element.key}')`

                listOfPromisesHead.push(new Promise((resolve, reject) => {
                    element.model.read(newPath, {
                        success: function (oDataRoot, oResponse) {
                            resolve(oDataRoot)
                        },
                        error: function (error) {
                            reject(error)
                        }
                    })
                }))

                listOfPromisesMIC.push(new Promise((resolve, reject) => {
                    element.model.read(`${newPath}/to_insresultmic`, {
                        success: function (oDataRoot, oResponse) {
                            resolve(oDataRoot)
                        },
                        error: function (error) {
                            reject(error)
                        }
                    })
                }))

                listOfPromisesDefect.push(new Promise((resolve, reject) => {
                    element.model.read(`${newPath}/to_insresultdefect`, {
                        success: function (oDataRoot, oResponse) {
                            resolve(oDataRoot)
                        },
                        error: function (error) {
                            reject(error)
                        }
                    })
                }))

                listOfPromisesValue.push(new Promise((resolve, reject) => {
                    element.model.read(`${newPath}/to_insresultvalue`, {
                        success: function (oDataRoot, oResponse) {
                            resolve(oDataRoot)
                        },
                        error: function (error) {
                            reject(error)
                        }
                    })
                }))
            })



            /* get selected line */
            // let aContexts = this.extensionAPI.getSelectedContexts();

            // /* get data to print */
            // aContexts.forEach(element => {
            //     let oModel = element.getModel()

            //     listOfPromisesHead.push(new Promise((resolve, reject) => {
            //         oModel.read(element.getPath(), {
            //             success: function (oDataRoot, oResponse) {
            //                 resolve(oDataRoot)
            //             },
            //             error: function (error) {
            //                 reject(error)
            //             }
            //         })
            //     }))

            //     listOfPromisesMIC.push(new Promise((resolve, reject) => {
            //         oModel.read(`${element.getPath()}/to_insresultmic`, {
            //             success: function (oDataRoot, oResponse) {
            //                 resolve(oDataRoot)
            //             },
            //             error: function (error) {
            //                 reject(error)
            //             }
            //         })
            //     }))

            //     listOfPromisesDefect.push(new Promise((resolve, reject) => {
            //         oModel.read(`${element.getPath()}/to_insresultdefect`, {
            //             success: function (oDataRoot, oResponse) {
            //                 resolve(oDataRoot)
            //             },
            //             error: function (error) {
            //                 reject(error)
            //             }
            //         })
            //     }))

            //     listOfPromisesValue.push(new Promise((resolve, reject) => {
            //         oModel.read(`${element.getPath()}/to_insresultvalue`, {
            //             success: function (oDataRoot, oResponse) {
            //                 resolve(oDataRoot)
            //             },
            //             error: function (error) {
            //                 reject(error)
            //             }
            //         })
            //     }))
            // })

            Promise.all(listOfPromisesHead)
                .then(resultHeader => {
                    Promise.all(listOfPromisesMIC)
                        .then(resultMIC => {
                            Promise.all(listOfPromisesValue)
                                .then(resultValue => {
                                    Promise.all(listOfPromisesDefect)
                                        .then(resultDefect => {
                                            /* Initialize */
                                            let _spreadsheet = XLSX.utils.book_new();
                                            let _countDoc = 0;
                                            let _row = [];

                                            const _styleTitle = {
                                                font: {
                                                    bold: true,
                                                    name: "Times New Roman",
                                                    sz: 22
                                                },
                                                alignment: {
                                                    horizontal: "center",
                                                    vertical: "center",
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleHeader = {
                                                font: {
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                alignment: {
                                                    horizontal: "left",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleHeaderTable = {
                                                font: {
                                                    bold: true,
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                fill: {
                                                    patternType: 'solid',
                                                    fgColor: { rgb: 'FCE4D6' }
                                                },
                                                alignment: {
                                                    horizontal: "center",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleHeaderTable_B12 = {
                                                font: {
                                                    bold: true,
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                fill: {
                                                    patternType: 'solid',
                                                    fgColor: { rgb: 'FCE4D6' }
                                                },
                                                alignment: {
                                                    horizontal: "center",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleHeaderTable_B13 = {
                                                font: {
                                                    bold: true,
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                fill: {
                                                    patternType: 'solid',
                                                    fgColor: { rgb: 'FCE4D6' }
                                                },
                                                alignment: {
                                                    horizontal: "center",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleLeft = {
                                                font: {
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                alignment: {
                                                    horizontal: "left",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleCenter = {
                                                font: {
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                alignment: {
                                                    horizontal: "center",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleRight = {
                                                font: {
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                alignment: {
                                                    horizontal: "right",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }

                                            const _styleSumColor = {
                                                font: {
                                                    bold: true,
                                                    name: "Times New Roman",
                                                    sz: 11
                                                },
                                                fill: {
                                                    patternType: 'solid',
                                                    fgColor: { rgb: 'FFE699' }
                                                },
                                                alignment: {
                                                    horizontal: "center",
                                                    vertical: "center",
                                                    wrapText: true
                                                },
                                                border: {
                                                    top: { style: "thin", color: { rgb: "000000" } },
                                                    bottom: { style: "thin", color: { rgb: "000000" } },
                                                    left: { style: "thin", color: { rgb: "000000" } },
                                                    right: { style: "thin", color: { rgb: "000000" } }
                                                }
                                            }
                                            /* Initialize */

                                            resultHeader.forEach((_head, i) => {
                                                let _excelData = [];
                                                let _excelMerge = [];
                                                let _excelStyle = [];

                                                /* Header data */
                                                _excelData.push([])
                                                _excelData.push(["", " ", " ", "", " ", "INSPECTION REPORT", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "Mã quản lý ISO", " ", " ", " "])
                                                _excelData.push(["", " ", " ", "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", " ", " ", " "])
                                                _excelData.push(["", " ", " ", "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "Section: IQC/LQC/QA", " ", " ", " "])
                                                _excelData.push(["", " ", " ", "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", " ", " ", " "])

                                                _excelMerge.push(
                                                    { s: { r: 1, c: 1 }, e: { r: 4, c: 4 } },
                                                    { s: { r: 1, c: 5 }, e: { r: 4, c: 17 } },
                                                    { s: { r: 1, c: 18 }, e: { r: 2, c: 21 } },
                                                    { s: { r: 3, c: 18 }, e: { r: 4, c: 21 } }
                                                )

                                                this.appendStyleMergeCell(_styleHeader,
                                                    [
                                                        { s: { r: 1, c: 1 }, e: { r: 4, c: 4 } },
                                                        { s: { r: 1, c: 5 }, e: { r: 4, c: 17 } },
                                                        { s: { r: 1, c: 18 }, e: { r: 2, c: 21 } },
                                                        { s: { r: 3, c: 18 }, e: { r: 4, c: 21 } }
                                                    ]
                                                ).forEach(value => {
                                                    _excelStyle.push(value)
                                                });

                                                this.appendStyleMergeCell(_styleTitle,
                                                    [
                                                        { s: { r: 1, c: 5 }, e: { r: 4, c: 13 } }
                                                    ]
                                                ).forEach(value => {
                                                    _excelStyle.push(value)
                                                });
                                                var _inspector = ' ' // this.oView.byId("Inspector").getValue();

                                                _excelData.push(["", " ", " ", "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", "Inspector", "Checked", "Approved"])
                                                _excelData.push(["", " ", " ", "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", _inspector, " ", " "])
                                                _excelData.push(["",
                                                    "SKU/ Part no", _head.Material, "",
                                                    "Q'ty Lot", _head.Quantity,
                                                    "Inspection lot", _head.InspectionLot, " ", "",
                                                    "Production Line", " ", _head.WorkCenter, "",
                                                    "Inspection date", " ", (_head.InspectionSubsetDate ? _head.InspectionSubsetDate : " "), " ", "", " ", " ", " "])
                                                _excelData.push(["",
                                                    "Model Name/\nPart Name", _head.ProductDescription, "",
                                                    "Inspection\nSample Q'ty", _head.InspectionLotSampleQuantity,
                                                    "UD", _head.InspLotUsageDecisionValuation, " ", "",
                                                    "Production date/\nDelivery date", " ", (_head.PostingDate ? _head.PostingDate.toLocaleDateString('en-AU') : ''), "",
                                                    "Customer/ Supplier", " ", (_head.Customer ? _head.Customer : _head.Supplier), " ", "", " ", " ", " "])
                                                _excelData.push(["", " ", " ", "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", "Date", "Date", "Date"])
                                                _excelData.push([])

                                                _excelMerge.push(
                                                    { s: { r: 6, c: 19 }, e: { r: 8, c: 19 } },
                                                    { s: { r: 6, c: 20 }, e: { r: 8, c: 20 } },
                                                    { s: { r: 6, c: 21 }, e: { r: 8, c: 21 } },
                                                    { s: { r: 7, c: 7 }, e: { r: 7, c: 8 } },
                                                    { s: { r: 7, c: 10 }, e: { r: 7, c: 11 } },
                                                    { s: { r: 7, c: 14 }, e: { r: 7, c: 15 } },
                                                    { s: { r: 7, c: 16 }, e: { r: 7, c: 17 } },
                                                    { s: { r: 8, c: 7 }, e: { r: 8, c: 8 } },
                                                    { s: { r: 8, c: 10 }, e: { r: 8, c: 11 } },
                                                    { s: { r: 8, c: 14 }, e: { r: 8, c: 15 } },
                                                    { s: { r: 8, c: 16 }, e: { r: 8, c: 17 } },
                                                )

                                                this.appendStyleMergeCell(_styleHeader,
                                                    [
                                                        { s: { r: 6, c: 19 }, e: { r: 8, c: 19 } },
                                                        { s: { r: 6, c: 20 }, e: { r: 8, c: 20 } },
                                                        { s: { r: 6, c: 21 }, e: { r: 8, c: 21 } },
                                                        { s: { r: 7, c: 7 }, e: { r: 7, c: 8 } },
                                                        { s: { r: 7, c: 10 }, e: { r: 7, c: 11 } },
                                                        { s: { r: 7, c: 14 }, e: { r: 7, c: 15 } },
                                                        { s: { r: 7, c: 16 }, e: { r: 7, c: 17 } },
                                                        { s: { r: 8, c: 7 }, e: { r: 8, c: 8 } },
                                                        { s: { r: 8, c: 10 }, e: { r: 8, c: 11 } },
                                                        { s: { r: 8, c: 14 }, e: { r: 8, c: 15 } },
                                                        { s: { r: 8, c: 16 }, e: { r: 8, c: 17 } },
                                                    ]
                                                ).forEach(value => {
                                                    _excelStyle.push(value)
                                                });

                                                _excelStyle.push(
                                                    {
                                                        cell: `${this.convertExcelColCharacter(19)}${6}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(20)}${6}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(21)}${6}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(1)}${8}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(2)}${8}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(4)}${8}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(5)}${8}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(6)}${8}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(12)}${8}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(1)}${9}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(2)}${9}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(4)}${9}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(5)}${9}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(6)}${9}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(12)}${9}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(19)}${10}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(20)}${10}`,
                                                        style: _styleHeader
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(21)}${10}`,
                                                        style: _styleHeader
                                                    })
                                                /* Header data */
                                                /* Header table */
                                                _row = []
                                                _row.push("");
                                                _row.push("Serial No");
                                                _row.push("Q'ty");
                                                // _row.push("Sum minus point");
                                                // _row.push("");
                                                // _row.push("Sum remain point");
                                                // _row.push(" ");

                                                let _countCell = 3;
                                                var MICmap = []
                                                var lastChar = ''
                                                console.log("resultMIC[_countDoc].results", resultMIC[_countDoc].results);
                                                resultMIC[_countDoc].results.forEach((_mic, i) => {
                                                    _row.push(_mic.InspectionCharacteristicText ? _mic.InspectionCharacteristicText : '');
                                                    _row.push(" ");
                                                    _row.push(" ");
                                                    _excelMerge.push(
                                                        { s: { r: 11, c: _countCell }, e: { r: 12, c: _countCell + 2 } }
                                                    )

                                                    this.appendStyleMergeCell(_styleHeaderTable,
                                                        [
                                                            { s: { r: 11, c: _countCell }, e: { r: 12, c: _countCell + 2 } }
                                                        ]
                                                    ).forEach(value => {
                                                        _excelStyle.push(value)
                                                    });

                                                    MICmap.push({
                                                        no: i + 1,
                                                        ch: _mic.InspectionCharacteristic
                                                    })

                                                    lastChar = _mic.InspectionCharacteristic

                                                    _countCell += 3;
                                                    if (_mic.InspectionCharacteristicText) {
                                                        _row.push("Tên lỗi");
                                                        _row.push(" ");
                                                        _row.push(" ");

                                                        // Merge + style cho Tên lỗi (y chang MIC)
                                                        _excelMerge.push(
                                                            { s: { r: 11, c: _countCell }, e: { r: 12, c: _countCell + 2 } }
                                                        );
                                                        this.appendStyleMergeCell(
                                                            _styleHeaderTable,
                                                            [{ s: { r: 11, c: _countCell }, e: { r: 12, c: _countCell + 2 } }]
                                                        ).forEach(v => _excelStyle.push(v));

                                                        // Tăng tiếp sang nhóm kế
                                                        _countCell += 3;
                                                    }
                                                })
                                                // console.log("_row", _row);
                                                _excelData.push(_row)

                                                _excelMerge.push(
                                                    { s: { r: 11, c: 2 }, e: { r: 12, c: 2 } },
                                                    // { s: { r: 11, c: 3 }, e: { r: 12, c: 4 } },
                                                    //   { s: { r: 11, c: 5 }, e: { r: 12, c: 6 } }
                                                )

                                                _row = []
                                                _row.push("");
                                                _row.push("Sample No.");
                                                _row.push(" ");
                                                _row.push(" ");
                                                _row.push(" ");
                                                // _row.push(" ");
                                                // _row.push(" ");
                                                resultMIC[_countDoc].results.forEach((_mic, i) => {
                                                    _row.push(" ");
                                                    _row.push(" ");
                                                    _row.push(" ");
                                                    _row.push(" ");
                                                    _row.push(" ");
                                                    _row.push(" ");
                                                })
                                                _excelData.push(_row)

                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                    [
                                                        { s: { r: 11, c: 2 }, e: { r: 12, c: 2 } },
                                                        // { s: { r: 11, c: 3 }, e: { r: 12, c: 4 } },
                                                        // { s: { r: 11, c: 5 }, e: { r: 12, c: 6 } }
                                                    ]
                                                ).forEach(value => {
                                                    _excelStyle.push(value)
                                                });

                                                _excelStyle.push(
                                                    {
                                                        cell: `${this.convertExcelColCharacter(1)}${12}`,
                                                        style: _styleHeaderTable_B12
                                                    },
                                                    {
                                                        cell: `${this.convertExcelColCharacter(1)}${13}`,
                                                        style: _styleHeaderTable_B13
                                                    }
                                                )
                                                /* Header table */

                                                /* Table data */
                                                let _prevSerial = '';
                                                let _indexItem = 13;
                                                let _countMIC = 0;
                                                let _defectPts = 0;
                                                let _sumDefect = 0;
                                                // let _sumDefectRemain = 0;

                                                let _prevNoChar = 0
                                                let char = ''

                                                _row = []
                                                resultValue[_countDoc].results.forEach((_value, i) => {
                                                    // console.log("_value", _value);
                                                    if (_value.SerialOrSample == '') {
                                                        _value.SerialOrSample = " "
                                                    }
                                                    // if (_value.SerialOrSample != '') {
                                                    if (_prevSerial != _value.SerialOrSample &&
                                                        _prevSerial != '') {
                                                        char = MICmap.find(x => x.ch == lastChar)
                                                        if (char != undefined) {
                                                            if (char.no != _prevNoChar) {
                                                                for (let i = 0; i < char.no - _prevNoChar; i++) {
                                                                    _row.push(" ");
                                                                    _row.push(" ");
                                                                    _row.push(" ");
                                                                    _row.push(" ");
                                                                    _row.push(" ");
                                                                    _row.push(" ");
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                                    )

                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                                    )

                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });

                                                                    _countMIC += 1;
                                                                }
                                                            }
                                                            _prevNoChar = char.no
                                                        }

                                                        // _row[3] = _defectPts
                                                        //_row[5] = (_countMIC * 10 - _defectPts)
                                                        // _sumDefect += _defectPts
                                                        // _sumDefectRemain += (_countMIC * 10 - _defectPts)
                                                        // console.log("_row", _row);
                                                        _excelData.push(_row)
                                                        _indexItem += 1
                                                        _prevSerial = ''
                                                        _countMIC = 0
                                                        _defectPts = 0
                                                        _prevNoChar = 0
                                                    }
                                                    // new row
                                                    if (_prevSerial == '') {
                                                        _row = []
                                                        _row.push("");
                                                        _row.push(_value.SerialOrSample);
                                                        _row.push("1");// Fixed value 1
                                                        // _row.push(" ");
                                                        // _row.push(" ");


                                                        // _excelMerge.push(
                                                        //     { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                        //     // { s: { r: _indexItem, c: 5 }, e: { r: _indexItem, c: 6 } }
                                                        // )

                                                        // this.appendStyleMergeCell(_styleCenter,
                                                        //     [
                                                        //         { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                        //         // { s: { r: _indexItem, c: 5 }, e: { r: _indexItem, c: 6 } }
                                                        //     ]
                                                        // ).forEach(value => {
                                                        //     _excelStyle.push(value)
                                                        // });

                                                        _excelStyle.push(
                                                            {
                                                                cell: `${this.convertExcelColCharacter(1)}${_indexItem + 1}`,
                                                                style: _styleCenter
                                                            },
                                                            {
                                                                cell: `${this.convertExcelColCharacter(2)}${_indexItem + 1}`,
                                                                style: _styleCenter
                                                            }
                                                        )
                                                    }

                                                    char = MICmap.find(x => x.ch == _value.InspectionCharacteristic)
                                                    // console.log("char", char);
                                                    if (char != undefined) {
                                                        if (char.no != _prevNoChar + 1) {
                                                            for (let i = 0; i < char.no - _prevNoChar - 1; i++) {
                                                                _row.push(" ");
                                                                _row.push(" ");
                                                                _row.push(" ");
                                                                _row.push(" ");
                                                                _row.push(" ");
                                                                _row.push(" ");
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                                )

                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                                )

                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });

                                                                _countMIC += 1;
                                                            }
                                                        }
                                                        _prevNoChar = char.no
                                                    }
                                                    // console.log("_value", _value);

                                                    _row.push(_value.MICResult);
                                                    _row.push(" ");
                                                    _row.push(" ");


                                                    _excelMerge.push(
                                                        { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                    )

                                                    this.appendStyleMergeCell(_styleCenter,
                                                        [
                                                            { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                        ]
                                                    ).forEach(value => {
                                                        _excelStyle.push(value)
                                                    });

                                                    if (_value.MICResult && _value.MICResult != 'Pass') {
                                                        var defectCodeTextNew = ""
                                                        const uniqueDefect = resultDefect[_countDoc].results.find(result =>
                                                            _value.InspectionCharacteristic === result.InspectionCharacteristic &&
                                                            Number(_value.SerialOrSample) == Number(result.DefectText)
                                                        );
                                                        console.log("resultDefect[_countDoc].results", resultDefect[_countDoc].results);

                                                        if (uniqueDefect) {
                                                            defectCodeTextNew = uniqueDefect.DefectCodeText;
                                                        }
                                                        // console.log("defectCodeTextNew", defectCodeTextNew);
                                                        _row.push(defectCodeTextNew);
                                                        _row.push(" ");
                                                        _row.push(" ");
                                                    } else {
                                                        // Nếu Pass thì vẫn phải push 3 cells trống
                                                        _row.push(" ");
                                                        _row.push(" ");
                                                        _row.push(" ");
                                                    }

                                                    _excelMerge.push(
                                                        { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                    )

                                                    this.appendStyleMergeCell(_styleCenter,
                                                        [
                                                            { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                        ]
                                                    ).forEach(value => {
                                                        _excelStyle.push(value)
                                                    });


                                                    let _countDefect = this.calculateDefectPoint(_value.DefectClassText)

                                                    // if (_countDefect != 0 && _value.DefectCode != '') {
                                                    //     _arrDefect.push({
                                                    //         serial: _value.SerialOrSample,
                                                    //         defectCode: _value.DefectCode,
                                                    //         defectCodeText: _value.DefectCodeText,
                                                    //         defectPts: _countDefect
                                                    //     })
                                                    // }

                                                    _defectPts += _countDefect;

                                                    _countMIC += 1;
                                                    _prevSerial = _value.SerialOrSample;
                                                    // }
                                                })

                                                char = MICmap.find(x => x.ch == lastChar)
                                                if (char != undefined) {
                                                    if (char.no != _prevNoChar) {
                                                        for (let i = 0; i < char.no - _prevNoChar; i++) {
                                                            _row.push(" ");
                                                            _row.push(" ");
                                                            _row.push(" ");
                                                            _row.push(" ");
                                                            _row.push(" ");
                                                            _row.push(" ");
                                                            _excelMerge.push(
                                                                { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                            )

                                                            this.appendStyleMergeCell(_styleCenter,
                                                                [
                                                                    { s: { r: _indexItem, c: 3 + _countMIC * 6 }, e: { r: _indexItem, c: 5 + _countMIC * 6 } }
                                                                ]
                                                            ).forEach(value => {
                                                                _excelStyle.push(value)
                                                            });
                                                            _excelMerge.push(
                                                                { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                            )

                                                            this.appendStyleMergeCell(_styleCenter,
                                                                [
                                                                    { s: { r: _indexItem, c: 6 + _countMIC * 6 }, e: { r: _indexItem, c: 8 + _countMIC * 6 } }
                                                                ]
                                                            ).forEach(value => {
                                                                _excelStyle.push(value)
                                                            });

                                                            _countMIC += 1;
                                                        }
                                                    }
                                                    _prevNoChar = char.no
                                                }

                                                if (_countMIC != 0) {
                                                    // _row[3] = _defectPts
                                                    //_row[5] = (_countMIC * 10 - _defectPts)
                                                    // _sumDefect += _defectPts
                                                    // _sumDefectRemain += (_countMIC * 10 - _defectPts)
                                                    _countMIC -= 1;
                                                    _excelData.push(_row)

                                                    _indexItem += 1
                                                }
                                                // _excelData.push(["", "Sum minus point", _sumDefect, "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", " ", " ", " "])
                                                // _excelMerge.push(
                                                //     { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                //     { s: { r: _indexItem, c: 5 }, e: { r: _indexItem, c: 6 } }
                                                // )
                                                // _countMIC = 0
                                                // resultMIC[_countDoc].results.forEach((_mic, i) => {
                                                //     _excelMerge.push(
                                                //         { s: { r: _indexItem, c: 7 + _countMIC * 3 }, e: { r: _indexItem, c: 9 + _countMIC * 3 } }
                                                //     )
                                                //     _countMIC += 1;
                                                // })
                                                // _countMIC -= 1;
                                                // this.appendStyleMergeCell(_styleSumColor,
                                                //     [
                                                //         { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 9 + _countMIC * 3 } }
                                                //     ]
                                                // ).forEach(value => {
                                                //     _excelStyle.push(value)
                                                // });

                                                // _indexItem += 1
                                                // _excelData.push(["", "Sum remain point", _sumDefectRemain, "", " ", " ", " ", " ", " ", "", " ", " ", " ", "", " ", " ", " ", " ", "", " ", " ", " "])
                                                // _excelMerge.push(
                                                //     { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                //     { s: { r: _indexItem, c: 5 }, e: { r: _indexItem, c: 6 } }
                                                // )
                                                // _countMIC = 0
                                                // resultMIC[_countDoc].results.forEach((_mic, i) => {
                                                //     _excelMerge.push(
                                                //         { s: { r: _indexItem, c: 7 + _countMIC * 3 }, e: { r: _indexItem, c: 9 + _countMIC * 3 } }
                                                //     )
                                                //     _countMIC += 1;
                                                // })
                                                // _countMIC -= 1;
                                                // this.appendStyleMergeCell(_styleSumColor,
                                                //     [
                                                //         { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 9 + _countMIC * 3 } }
                                                //     ]
                                                // ).forEach(value => {
                                                //     _excelStyle.push(value)
                                                // });
                                                /* Table data */

                                                // _indexItem += 1
                                                _excelData.push([])

                                                // let listDefect = []

                                                // resultDefect[_countDoc].results.forEach(result => {
                                                //     var defect = listDefect.find(defect => defect.mic === result.InspectionCharacteristicText);
                                                //     if (defect !== undefined) {
                                                //         defect.data.push(defect)
                                                //     } else {
                                                //         listDefect.push({
                                                //             mic: result.InspectionCharacteristicText,
                                                //             data: [defect]
                                                //         })
                                                //     }
                                                // })

                                                var mod = Math.floor(resultMIC[_countDoc].results.length / 3);
                                                var div = resultMIC[_countDoc].results.length % 3;
                                                // console.log("mod", mod);

                                                var _indexMIC = 0


                                                for (let i = 0; i < mod; i++) {
                                                    _indexItem += 1
                                                    _row = []

                                                    let listDefectC1 = []
                                                    let listDefectC2 = []
                                                    let listDefectC3 = []
                                                    let maxCountDefect = 0

                                                    for (let j = 0; j < 3; j++) {
                                                        switch (j) {
                                                            case 0:
                                                                // console.log("resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText", resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText);
                                                                _row.push("")
                                                                _row.push(resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText)
                                                                _row.push(" ")
                                                                _row.push("")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                                    [
                                                                        { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 1 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });

                                                                resultDefect[_countDoc].results.forEach(result => {
                                                                    if (resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText === result.InspectionCharacteristicText) {
                                                                        listDefectC1.push(result)
                                                                    }
                                                                })

                                                                break
                                                            case 1:
                                                                _row.push(resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText)
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                                    [
                                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                // console.log("resultDefect[_countDoc].results", resultDefect[_countDoc].results);
                                                                resultDefect[_countDoc].results.forEach(result => {
                                                                    if (resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText === result.InspectionCharacteristicText) {
                                                                        listDefectC2.push(result)
                                                                    }
                                                                })


                                                                break
                                                            case 2:
                                                                _row.push(resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText)
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                                    [
                                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                resultDefect[_countDoc].results.forEach(result => {
                                                                    if (resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText === result.InspectionCharacteristicText) {
                                                                        listDefectC3.push(result)
                                                                    }
                                                                })


                                                                break
                                                        }
                                                        _indexMIC++
                                                    }
                                                    _excelData.push(_row)


                                                    _indexItem += 1
                                                    _excelData.push(["",
                                                        "Serial", "Defect code", "Defect Name", " ", "Minus Point", " ",
                                                        "Serial", " ", "Defect code", " ", "Defect Name", " ", "Minus Point", " ",
                                                        "Serial", " ", "Defect code", "", "Defect Name", " ", "Minus Point"])
                                                    _excelMerge.push(
                                                        { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } },
                                                        { s: { r: _indexItem, c: 9 }, e: { r: _indexItem, c: 10 } },
                                                        { s: { r: _indexItem, c: 11 }, e: { r: _indexItem, c: 12 } },
                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } },
                                                        { s: { r: _indexItem, c: 17 }, e: { r: _indexItem, c: 18 } },
                                                        { s: { r: _indexItem, c: 19 }, e: { r: _indexItem, c: 20 } },
                                                    )
                                                    this.appendStyleMergeCell(_styleCenter,
                                                        [
                                                            { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 5 } },
                                                            { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 13 } },
                                                            { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 21 } }
                                                        ]
                                                    ).forEach(value => {
                                                        _excelStyle.push(value)
                                                    });

                                                    /* defect */
                                                    let maxAcceptMinusPoint1 = 0;
                                                    let sumDefectPoint1 = 0;
                                                    let maxAcceptMinusPoint2 = 0;
                                                    let sumDefectPoint2 = 0;
                                                    let maxAcceptMinusPoint3 = 0;
                                                    let sumDefectPoint3 = 0;

                                                    let _indexMICDefect = 0
                                                    let _countDefect = 0

                                                    if (maxCountDefect < listDefectC1.length) {
                                                        maxCountDefect = listDefectC1.length
                                                    }
                                                    if (maxCountDefect < listDefectC2.length) {
                                                        maxCountDefect = listDefectC2.length
                                                    }
                                                    if (maxCountDefect < listDefectC3.length) {
                                                        maxCountDefect = listDefectC3.length
                                                    }

                                                    for (let i = 0; i < maxCountDefect; i++) {
                                                        _row = []
                                                        _indexItem += 1
                                                        for (let j = 0; j < 3; j++) {
                                                            switch (j) {
                                                                case 0:
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } }
                                                                    )
                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 5 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    if (listDefectC1[i] !== undefined) {
                                                                        _countDefect = this.calculateDefectPoint(listDefectC1[i].DefectClassText)
                                                                        _row.push("")
                                                                        _row.push(listDefectC1[i].DefectText)
                                                                        _row.push(listDefectC1[i].DefectCode ? listDefectC1[i].DefectCode : ' ')
                                                                        _row.push(listDefectC1[i].DefectCodeText ? listDefectC1[i].DefectCodeText : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(_countDefect ? _countDefect : ' ')
                                                                        sumDefectPoint1 += _countDefect
                                                                        maxAcceptMinusPoint1 = listDefectC1[i].MaxAcceptMinusPoint
                                                                    } else {
                                                                        _row.push("")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                    }

                                                                    break
                                                                case 1:
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } },
                                                                        { s: { r: _indexItem, c: 9 }, e: { r: _indexItem, c: 10 } },
                                                                        { s: { r: _indexItem, c: 11 }, e: { r: _indexItem, c: 12 } }
                                                                    )
                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 13 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    if (listDefectC2[i] !== undefined) {
                                                                        _countDefect = this.calculateDefectPoint(listDefectC2[i].DefectClassText)
                                                                        _row.push("")
                                                                        _row.push(listDefectC2[i].DefectText)//
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC2[i].DefectCode ? listDefectC2[i].DefectCode : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC2[i].DefectCodeText ? listDefectC2[i].DefectCodeText : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(_countDefect ? _countDefect : ' ')
                                                                        sumDefectPoint2 += _countDefect
                                                                        maxAcceptMinusPoint2 = listDefectC2[i].MaxAcceptMinusPoint
                                                                    } else {
                                                                        _row.push("")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                    }

                                                                    break
                                                                case 2:
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } },
                                                                        { s: { r: _indexItem, c: 17 }, e: { r: _indexItem, c: 18 } },
                                                                        { s: { r: _indexItem, c: 19 }, e: { r: _indexItem, c: 20 } }
                                                                    )
                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 21 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    if (listDefectC3[i] !== undefined) {
                                                                        _countDefect = this.calculateDefectPoint(listDefectC3[i].DefectClassText)
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC3[i].DefectText)//
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC3[i].DefectCode ? listDefectC3[i].DefectCode : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC3[i].DefectCodeText ? listDefectC3[i].DefectCodeText : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(_countDefect ? _countDefect : ' ')
                                                                        sumDefectPoint3 += _countDefect
                                                                        maxAcceptMinusPoint3 = listDefectC3[i].MaxAcceptMinusPoint
                                                                    } else {
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                    }
                                                                    break
                                                            }
                                                            _indexMICDefect++
                                                        }
                                                        _excelData.push(_row)
                                                    }

                                                    _indexItem += 1
                                                    // _excelData.push(["",
                                                    //     "Max. accept. Minus point", maxAcceptMinusPoint1 ? maxAcceptMinusPoint1 : " ", "Remain point", " ", maxAcceptMinusPoint1 ? maxAcceptMinusPoint1 - sumDefectPoint1 : " ", " ",
                                                    //     "Max. accept. Minus point", " ", maxAcceptMinusPoint2 ? maxAcceptMinusPoint2 : " ", " ", "Remain point", " ", maxAcceptMinusPoint2 ? maxAcceptMinusPoint2 - sumDefectPoint2 : " ", " ",
                                                    //     "Max. accept. Minus point", " ", maxAcceptMinusPoint3 ? maxAcceptMinusPoint3 : " ", "", "Remain point", " ", maxAcceptMinusPoint3 ? maxAcceptMinusPoint3 - sumDefectPoint3 : " "])

                                                    _excelData.push(["",
                                                        "Max. accept. Minus point", maxAcceptMinusPoint1 ? maxAcceptMinusPoint1 : " ", "Total Minus Point", " ", sumDefectPoint1 ? sumDefectPoint1 : " ", " ",
                                                        "Max. accept. Minus point", " ", maxAcceptMinusPoint2 ? maxAcceptMinusPoint2 : " ", " ", "Total Minus Point", " ", sumDefectPoint2 ? sumDefectPoint2 : " ", " ",
                                                        "Max. accept. Minus point", " ", maxAcceptMinusPoint3 ? maxAcceptMinusPoint3 : " ", "", "Total Minus Point", " ", sumDefectPoint3 ? sumDefectPoint3 : " "])
                                                    _excelMerge.push(
                                                        { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } },
                                                        { s: { r: _indexItem, c: 9 }, e: { r: _indexItem, c: 10 } },
                                                        { s: { r: _indexItem, c: 11 }, e: { r: _indexItem, c: 12 } },
                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } },
                                                        { s: { r: _indexItem, c: 17 }, e: { r: _indexItem, c: 18 } },
                                                        { s: { r: _indexItem, c: 19 }, e: { r: _indexItem, c: 20 } },
                                                    )
                                                    this.appendStyleMergeCell(_styleCenter,
                                                        [
                                                            { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 5 } },
                                                            { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 13 } },
                                                            { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 21 } }
                                                        ]
                                                    ).forEach(value => {
                                                        _excelStyle.push(value)
                                                    });

                                                    _indexItem += 1
                                                    _excelData.push([])
                                                }

                                                if (div != 0) {
                                                    let listDefectC1 = []
                                                    let listDefectC2 = []
                                                    let listDefectC3 = []
                                                    let maxCountDefect = 0

                                                    _indexItem += 1
                                                    _row = []
                                                    for (let j = 0; j < div; j++) {
                                                        switch (j) {
                                                            case 0:
                                                                _row.push("")
                                                                _row.push(resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText)
                                                                _row.push(" ")
                                                                _row.push("")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                                    [
                                                                        { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 1 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                resultDefect[_countDoc].results.forEach(result => {
                                                                    if (resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText === result.InspectionCharacteristicText) {
                                                                        listDefectC1.push(result)
                                                                    }
                                                                })
                                                                break
                                                            case 1:
                                                                _row.push(resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText)
                                                                _row.push(" ")
                                                                _row.push("")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push("")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                                    [
                                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                resultDefect[_countDoc].results.forEach(result => {
                                                                    if (resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText === result.InspectionCharacteristicText) {
                                                                        listDefectC2.push(result)
                                                                    }
                                                                })
                                                                break
                                                            case 2:
                                                                _row.push(resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText)
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push("")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                                    [
                                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                resultDefect[_countDoc].results.forEach(result => {
                                                                    if (resultMIC[_countDoc].results[_indexMIC].InspectionCharacteristicText === result.InspectionCharacteristicText) {
                                                                        listDefectC3.push(result)
                                                                    }
                                                                })
                                                                break
                                                        }
                                                        _indexMIC++
                                                    }
                                                    _excelData.push(_row)

                                                    _indexItem += 1
                                                    _row = []
                                                    for (let j = 0; j < div; j++) {
                                                        switch (j) {
                                                            case 0:
                                                                _row.push("")
                                                                _row.push("Serial")
                                                                _row.push("Defect code")
                                                                _row.push("Defect Name")
                                                                _row.push(" ")
                                                                _row.push("Minus Point")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 5 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                break
                                                            case 1:
                                                                _row.push("Serial")
                                                                _row.push(" ")
                                                                _row.push("Defect code")
                                                                _row.push(" ")
                                                                _row.push("Defect Name")
                                                                _row.push(" ")
                                                                _row.push("Minus Point")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } },
                                                                    { s: { r: _indexItem, c: 9 }, e: { r: _indexItem, c: 10 } },
                                                                    { s: { r: _indexItem, c: 11 }, e: { r: _indexItem, c: 12 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 13 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                break
                                                            case 2:
                                                                _row.push("Serial")
                                                                _row.push(" ")
                                                                _row.push("Defect code")
                                                                _row.push("")
                                                                _row.push("Defect Name")
                                                                _row.push(" ")
                                                                _row.push("Minus Point")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } },
                                                                    { s: { r: _indexItem, c: 17 }, e: { r: _indexItem, c: 18 } },
                                                                    { s: { r: _indexItem, c: 19 }, e: { r: _indexItem, c: 20 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 21 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                break
                                                        }
                                                        _indexMIC++
                                                    }
                                                    _excelData.push(_row)

                                                    let maxAcceptMinusPoint1 = 0;
                                                    let sumDefectPoint1 = 0;
                                                    let maxAcceptMinusPoint2 = 0;
                                                    let sumDefectPoint2 = 0;
                                                    let maxAcceptMinusPoint3 = 0;
                                                    let sumDefectPoint3 = 0;

                                                    let _indexMICDefect = 0
                                                    let _countDefect = 0

                                                    if (maxCountDefect < listDefectC1.length) {
                                                        maxCountDefect = listDefectC1.length
                                                    }
                                                    if (maxCountDefect < listDefectC2.length) {
                                                        maxCountDefect = listDefectC2.length
                                                    }
                                                    if (maxCountDefect < listDefectC3.length) {
                                                        maxCountDefect = listDefectC3.length
                                                    }

                                                    for (let i = 0; i < maxCountDefect; i++) {
                                                        _row = []
                                                        _indexItem += 1
                                                        for (let j = 0; j < div; j++) {
                                                            switch (j) {
                                                                case 0:
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } }
                                                                    )
                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 5 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    if (listDefectC1[i] !== undefined) {
                                                                        _countDefect = this.calculateDefectPoint(listDefectC1[i].DefectClassText)
                                                                        _row.push("")
                                                                        _row.push(listDefectC1[i].DefectText)
                                                                        _row.push(listDefectC1[i].DefectCode ? listDefectC1[i].DefectCode : ' ')
                                                                        _row.push(listDefectC1[i].DefectCodeText ? listDefectC1[i].DefectCodeText : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(_countDefect ? _countDefect : ' ')
                                                                        sumDefectPoint1 += _countDefect
                                                                        maxAcceptMinusPoint1 = listDefectC1[i].MaxAcceptMinusPoint
                                                                    } else {
                                                                        _row.push("")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                    }

                                                                    break
                                                                case 1:
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } },
                                                                        { s: { r: _indexItem, c: 9 }, e: { r: _indexItem, c: 10 } },
                                                                        { s: { r: _indexItem, c: 11 }, e: { r: _indexItem, c: 12 } }
                                                                    )
                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 13 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    if (listDefectC2[i] !== undefined) {
                                                                        _countDefect = this.calculateDefectPoint(listDefectC2[i].DefectClassText)
                                                                        _row.push("")
                                                                        _row.push(listDefectC2[i].DefectText)//
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC2[i].DefectCode ? listDefectC2[i].DefectCode : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC2[i].DefectCodeText ? listDefectC2[i].DefectCodeText : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(_countDefect ? _countDefect : ' ')
                                                                        sumDefectPoint2 += _countDefect
                                                                        maxAcceptMinusPoint2 = listDefectC2[i].MaxAcceptMinusPoint
                                                                    } else {
                                                                        _row.push("")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                    }

                                                                    break
                                                                case 2:
                                                                    _excelMerge.push(
                                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } },
                                                                        { s: { r: _indexItem, c: 17 }, e: { r: _indexItem, c: 18 } },
                                                                        { s: { r: _indexItem, c: 19 }, e: { r: _indexItem, c: 20 } }
                                                                    )
                                                                    this.appendStyleMergeCell(_styleCenter,
                                                                        [
                                                                            { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 21 } }
                                                                        ]
                                                                    ).forEach(value => {
                                                                        _excelStyle.push(value)
                                                                    });
                                                                    if (listDefectC3[i] !== undefined) {
                                                                        _countDefect = this.calculateDefectPoint(listDefectC3[i].DefectClassText)
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC3[i].DefectText)//
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC3[i].DefectCode ? listDefectC3[i].DefectCode : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(listDefectC3[i].DefectCodeText ? listDefectC3[i].DefectCodeText : ' ')
                                                                        _row.push(" ")
                                                                        _row.push(_countDefect ? _countDefect : ' ')
                                                                        sumDefectPoint3 += _countDefect
                                                                        maxAcceptMinusPoint3 = listDefectC3[i].MaxAcceptMinusPoint
                                                                    } else {
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                        _row.push(" ")
                                                                    }
                                                                    break
                                                            }
                                                            _indexMICDefect++
                                                        }
                                                        _excelData.push(_row)
                                                    }

                                                    _indexItem += 1
                                                    _row = []
                                                    for (let j = 0; j < div; j++) {
                                                        switch (j) {
                                                            case 0:
                                                                _row.push("")
                                                                _row.push("Max. accept. Minus point")
                                                                _row.push(maxAcceptMinusPoint1 ? maxAcceptMinusPoint1 : " ")
                                                                _row.push("Remain point")
                                                                _row.push(" ")
                                                                _row.push(maxAcceptMinusPoint1 ? maxAcceptMinusPoint1 - sumDefectPoint1 : " ")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 1 }, e: { r: _indexItem, c: 5 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                break
                                                            case 1:
                                                                _row.push("Max. accept. Minus point")
                                                                _row.push(" ")
                                                                _row.push(maxAcceptMinusPoint2 ? maxAcceptMinusPoint2 : " ")
                                                                _row.push(" ")
                                                                _row.push("Remain point")
                                                                _row.push(" ")
                                                                _row.push(maxAcceptMinusPoint2 ? maxAcceptMinusPoint2 - sumDefectPoint2 : " ")
                                                                _row.push(" ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 8 } },
                                                                    { s: { r: _indexItem, c: 9 }, e: { r: _indexItem, c: 10 } },
                                                                    { s: { r: _indexItem, c: 11 }, e: { r: _indexItem, c: 12 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 7 }, e: { r: _indexItem, c: 13 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                break
                                                            case 2:
                                                                _row.push("Max. accept. Minus point")
                                                                _row.push(" ")
                                                                _row.push(maxAcceptMinusPoint3 ? maxAcceptMinusPoint3 : " ")
                                                                _row.push("")
                                                                _row.push("Remain point")
                                                                _row.push(" ")
                                                                _row.push(maxAcceptMinusPoint3 ? maxAcceptMinusPoint3 - sumDefectPoint3 : " ")
                                                                _excelMerge.push(
                                                                    { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 16 } },
                                                                    { s: { r: _indexItem, c: 17 }, e: { r: _indexItem, c: 18 } },
                                                                    { s: { r: _indexItem, c: 19 }, e: { r: _indexItem, c: 20 } }
                                                                )
                                                                this.appendStyleMergeCell(_styleCenter,
                                                                    [
                                                                        { s: { r: _indexItem, c: 15 }, e: { r: _indexItem, c: 21 } }
                                                                    ]
                                                                ).forEach(value => {
                                                                    _excelStyle.push(value)
                                                                });
                                                                break
                                                        }
                                                        _indexMIC++
                                                    }
                                                    _excelData.push(_row)

                                                    _indexItem += 1
                                                    _excelData.push([])
                                                }

                                                _indexItem += 1
                                                _excelData.push(["", "Quy định điểm trừ QA", "⮾", "x", "", "∆"])
                                                _indexItem += 1
                                                _excelData.push(["", " ", "Lỗi nghiêm trọng", "Lỗi nặng", "", "Lỗi nhẹ"])
                                                _indexItem += 1
                                                _excelData.push(["", " ", "10", "5", "", "1"])
                                                _excelMerge.push(
                                                    { s: { r: _indexItem - 2, c: 1 }, e: { r: _indexItem, c: 1 } },
                                                    { s: { r: _indexItem - 2, c: 3 }, e: { r: _indexItem - 2, c: 4 } },
                                                    { s: { r: _indexItem - 1, c: 3 }, e: { r: _indexItem - 1, c: 4 } },
                                                    { s: { r: _indexItem, c: 3 }, e: { r: _indexItem, c: 4 } },
                                                )
                                                this.appendStyleMergeCell(_styleHeaderTable,
                                                    [
                                                        { s: { r: _indexItem - 2, c: 1 }, e: { r: _indexItem, c: 1 } }
                                                    ]
                                                ).forEach(value => {
                                                    _excelStyle.push(value)
                                                });
                                                this.appendStyleMergeCell(_styleCenter,
                                                    [
                                                        { s: { r: _indexItem - 2, c: 2 }, e: { r: _indexItem, c: 5 } }
                                                    ]
                                                ).forEach(value => {
                                                    _excelStyle.push(value)
                                                });

                                                var _xlsxData = XLSX.utils.aoa_to_sheet(_excelData)

                                                XLSX.utils.book_append_sheet(_spreadsheet, _xlsxData, _head.InspectionLot)

                                                _spreadsheet.Sheets[_head.InspectionLot]["!merges"] = _excelMerge;
                                                _spreadsheet.Sheets[_head.InspectionLot]["!cols"] = [
                                                    { wch: 2 },
                                                    { wch: 22 }, //
                                                    { wch: 14 },
                                                    { wch: 12 },
                                                    { wch: 12 },
                                                    { wch: 12 },
                                                    { wch: 12 },

                                                    { wch: 8 },
                                                    { wch: 13 }, //
                                                    { wch: 12 },

                                                    { wch: 4 },
                                                    { wch: 10 },
                                                    { wch: 16 },

                                                    { wch: 12 },
                                                    { wch: 12 },
                                                    { wch: 6 },

                                                    { wch: 15 }, //
                                                    { wch: 6 },
                                                    { wch: 12 },

                                                    { wch: 10 },
                                                    { wch: 10 },
                                                    { wch: 10 },

                                                    // end header
                                                    { wch: 10 },
                                                    { wch: 10 },
                                                    { wch: 10 },

                                                    { wch: 10 },
                                                    { wch: 10 },
                                                    { wch: 10 }
                                                ];
                                                _excelStyle.forEach(value => {
                                                    if (!_xlsxData[value.cell]) {
                                                        _xlsxData[value.cell] = {};
                                                    } _xlsxData[value.cell].s = value.style;
                                                })

                                                _countDoc += 1;

                                            })

                                            XLSX.writeFile(_spreadsheet, "ZQM01 - Inspection Result.xlsx");
                                            lv_close.close()
                                        })
                                })
                        })
                })
        }
    };
});