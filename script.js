// CSV信号数据可视化编辑器
class CSVSignalEditor {
    constructor() {
        this.originalData = null;
        this.currentData = null;
        this.chart = null;
        this.isDragging = false;
        this.draggedDatasetIndex = null;
        this.draggedPointIndex = null;
        this.lastEditedPoint = null;
        
        this.initializeElements();
        this.bindEvents();
    }

    // 初始化DOM元素
    initializeElements() {
        this.elements = {
            csvFile: document.getElementById('csvFile'),
            uploadArea: document.getElementById('uploadArea'),
            fileInfo: document.getElementById('fileInfo'),
            fileName: document.getElementById('fileName'),
            clearFile: document.getElementById('clearFile'),
            chartSection: document.getElementById('chartSection'),
            dataInfo: document.getElementById('dataInfo'),
            messageArea: document.getElementById('messageArea'),
            exportData: document.getElementById('exportData'),
            resetData: document.getElementById('resetData'),
            chartCanvas: document.getElementById('signalChart')
        };
    }

    // 绑定事件监听器
    bindEvents() {
        // 文件上传相关事件
        this.elements.uploadArea.addEventListener('click', () => this.elements.csvFile.click());
        this.elements.csvFile.addEventListener('change', (e) => this.handleFileSelect(e));
        this.elements.clearFile.addEventListener('click', () => this.clearFile());
        
        // 拖拽上传事件
        this.elements.uploadArea.addEventListener('dragover', (e) => this.handleDragOver(e));
        this.elements.uploadArea.addEventListener('dragleave', (e) => this.handleDragLeave(e));
        this.elements.uploadArea.addEventListener('drop', (e) => this.handleDrop(e));

        // 图表控制事件
        this.elements.exportData.addEventListener('click', () => this.exportData());
        this.elements.resetData.addEventListener('click', () => this.resetData());
    }

    // 处理文件选择
    handleFileSelect(event) {
        const file = event.target.files[0];
        if (file) {
            this.processFile(file);
        }
    }

    // 处理拖拽悬停
    handleDragOver(event) {
        event.preventDefault();
        this.elements.uploadArea.classList.add('dragover');
    }

    // 处理拖拽离开
    handleDragLeave(event) {
        event.preventDefault();
        this.elements.uploadArea.classList.remove('dragover');
    }

    // 处理文件拖拽放下
    handleDrop(event) {
        event.preventDefault();
        this.elements.uploadArea.classList.remove('dragover');
        
        const files = event.dataTransfer.files;
        if (files.length > 0) {
            this.processFile(files[0]);
        }
    }

    // 处理文件
    processFile(file) {
        if (!file.name.toLowerCase().endsWith('.csv')) {
            this.showError('请选择CSV格式的文件');
            return;
        }

        this.elements.fileName.textContent = file.name;
        this.elements.fileInfo.style.display = 'flex';

        // 使用Papa Parse解析CSV文件
        Papa.parse(file, {
            header: false,
            skipEmptyLines: true,
            complete: (results) => this.handleCSVData(results.data),
            error: (error) => this.showError('CSV文件解析失败: ' + error.message)
        });
    }

    // 处理CSV数据
    handleCSVData(data) {
        try {
            if (data.length < 2) {
                this.showError('CSV文件数据不足，至少需要包含表头和一行数据');
                return;
            }

            // 跳过第一行表头，处理数据行
            const dataRows = data.slice(1);
            const hzValues = [];
            const signal1Values = [];
            const signal2Values = [];

            dataRows.forEach((row, index) => {
                if (row.length < 3) {
                    this.showError(`第${index + 2}行数据不足，需要至少3列`);
                    return;
                }

                const hz = parseFloat(row[0]);
                const signal1 = parseFloat(row[1]);
                const signal2 = parseFloat(row[2]);

                if (isNaN(hz) || isNaN(signal1) || isNaN(signal2)) {
                    this.showError(`第${index + 2}行数据格式错误，请确保所有列都是数字`);
                    return;
                }

                hzValues.push(hz);
                signal1Values.push(signal1);
                signal2Values.push(signal2);
            });

            if (hzValues.length === 0) {
                this.showError('没有有效的数据行');
                return;
            }

            // 保存原始数据和当前数据
            this.originalData = {
                headers: data[0],
                hz: hzValues,
                signal1: signal1Values,
                signal2: signal2Values
            };

            this.currentData = JSON.parse(JSON.stringify(this.originalData));

            // 显示图表
            this.showChart();
            this.updateDataInfo();
            this.showSuccess(`成功加载${hzValues.length}行数据`);

        } catch (error) {
            this.showError('数据处理失败: ' + error.message);
        }
    }

    // 显示图表
    showChart() {
        this.elements.chartSection.style.display = 'block';
        
        // 销毁现有图表
        if (this.chart) {
            this.chart.destroy();
        }

        const ctx = this.elements.chartCanvas.getContext('2d');
        
        this.chart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: this.currentData.hz,
                datasets: [
                    {
                        label: this.currentData.headers[1] || '信号强度1',
                        data: this.currentData.signal1,
                        borderColor: 'rgb(102, 126, 234)',
                        backgroundColor: 'rgba(102, 126, 234, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: 'rgb(102, 126, 234)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    },
                    {
                        label: this.currentData.headers[2] || '信号强度2',
                        data: this.currentData.signal2,
                        borderColor: 'rgb(118, 75, 162)',
                        backgroundColor: 'rgba(118, 75, 162, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: 'rgb(118, 75, 162)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    title: {
                        display: true,
                        text: '信号强度曲线',
                        font: {
                            size: 16,
                            weight: 'bold'
                        }
                    },
                    legend: {
                        display: true,
                        position: 'top'
                    },
                    tooltip: {
                        enabled: false
                    }
                },
                scales: {
                    x: {
                        display: true,
                        title: {
                            display: true,
                            text: '频率 (Hz)'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    },
                    y: {
                        display: true,
                        title: {
                            display: true,
                            text: '信号强度 (dB)'
                        },
                        grid: {
                            color: 'rgba(0, 0, 0, 0.1)'
                        }
                    }
                },
                onHover: (event, activeElements) => {
                    this.handleChartHover(event, activeElements);
                }
            }
        });

        // 添加拖拽事件监听
        this.addDragListeners();
    }

    // 添加拖拽事件监听器
    addDragListeners() {
        const canvas = this.elements.chartCanvas;
        
        canvas.addEventListener('mousedown', (e) => {
            const activeElements = this.chart.getElementsAtEventForMode(e, 'nearest', { intersect: true }, true);
            if (activeElements.length > 0) {
                this.startDrag(activeElements[0]);
            }
        });

        canvas.addEventListener('mousemove', (e) => {
            if (this.isDragging) {
                this.handleDrag(e);
            }
        });

        canvas.addEventListener('mouseup', () => {
            this.endDrag();
        });

        canvas.addEventListener('mouseleave', () => {
            this.endDrag();
        });
    }

    // 开始拖拽
    startDrag(element) {
        this.isDragging = true;
        this.draggedDatasetIndex = element.datasetIndex;
        this.draggedPointIndex = element.index;
        
        // 改变鼠标样式
        this.elements.chartCanvas.style.cursor = 'ns-resize';
    }

    // 处理拖拽
    handleDrag(event) {
        if (!this.isDragging) return;

        const canvasPosition = Chart.helpers.getRelativePosition(event, this.chart);
        const dataY = this.chart.scales.y.getValueForPixel(canvasPosition.y);
        
        // 限制只能垂直移动
        if (dataY !== null && !isNaN(dataY)) {
            const dataset = this.chart.data.datasets[this.draggedDatasetIndex];
            dataset.data[this.draggedPointIndex] = dataY;
            
            // 更新当前数据
            if (this.draggedDatasetIndex === 0) {
                this.currentData.signal1[this.draggedPointIndex] = dataY;
            } else {
                this.currentData.signal2[this.draggedPointIndex] = dataY;
            }
            
            // 更新最近编辑的数据点信息
            this.lastEditedPoint = {
                label: dataset.label,
                x: this.currentData.hz[this.draggedPointIndex],
                y: dataY
            };
            
            this.chart.update('none'); // 无动画更新
            this.updateDataInfo();
        }
    }

    // 结束拖拽
    endDrag() {
        this.isDragging = false;
        this.draggedDatasetIndex = null;
        this.draggedPointIndex = null;
        this.elements.chartCanvas.style.cursor = 'default';
    }

    // 处理图表悬停
    handleChartHover(event, activeElements) {
        if (this.isDragging) return;
        
        if (activeElements.length > 0) {
            this.elements.chartCanvas.style.cursor = 'ns-resize';
        } else {
            this.elements.chartCanvas.style.cursor = 'default';
        }
    }

    // 更新数据信息
    updateDataInfo() {
        if (this.lastEditedPoint) {
            const { label, x, y } = this.lastEditedPoint;
            this.elements.dataInfo.textContent = `(${label}, ${x}, ${y.toFixed(2)})`;
        } else if (this.currentData) {
            this.elements.dataInfo.textContent = '(-, -, -)';
        }
    }

    // 导出数据
    exportData() {
        if (!this.currentData) {
            this.showError('没有数据可以导出');
            return;
        }

        try {
            let csvContent = this.currentData.headers.join(',') + '\n';
            
            for (let i = 0; i < this.currentData.hz.length; i++) {
                const row = [
                    this.currentData.hz[i],
                    this.currentData.signal1[i],
                    this.currentData.signal2[i]
                ].join(',');
                csvContent += row + '\n';
            }

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', 'edited_signals.csv');
            link.style.visibility = 'hidden';
            
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            
            this.showSuccess('CSV文件已成功导出');
        } catch (error) {
            this.showError('导出失败: ' + error.message);
        }
    }

    // 恢复数据
    resetData() {
        if (!this.originalData) {
            this.showError('没有原始数据可以恢复');
            return;
        }

        this.currentData = JSON.parse(JSON.stringify(this.originalData));
        
        if (this.chart) {
            this.chart.data.labels = this.currentData.hz;
            this.chart.data.datasets[0].data = this.currentData.signal1;
            this.chart.data.datasets[0].label = this.currentData.headers[1] || '信号强度1';
            this.chart.data.datasets[1].data = this.currentData.signal2;
            this.chart.data.datasets[1].label = this.currentData.headers[2] || '信号强度2';
            this.chart.update();
        }
        
        this.updateDataInfo();
        this.showSuccess('数据已恢复为原始状态');
    }



    // 清除文件
    clearFile() {
        this.elements.csvFile.value = '';
        this.elements.fileInfo.style.display = 'none';
        this.elements.chartSection.style.display = 'none';
        
        if (this.chart) {
            this.chart.destroy();
            this.chart = null;
        }
        
        this.originalData = null;
        this.currentData = null;
        this.lastEditedPoint = null;
        
        this.showSuccess('文件已清除');
    }

    // 显示错误信息
    showError(message) {
        this.elements.messageArea.textContent = message;
        this.elements.messageArea.className = 'error';
        
        setTimeout(() => {
            this.elements.messageArea.textContent = '';
            this.elements.messageArea.className = '';
        }, 5000);
    }

    // 显示成功信息
    showSuccess(message) {
        this.elements.messageArea.textContent = message;
        this.elements.messageArea.className = 'success';
        
        setTimeout(() => {
            this.elements.messageArea.textContent = '';
            this.elements.messageArea.className = '';
        }, 3000);
    }
}

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new CSVSignalEditor();
});