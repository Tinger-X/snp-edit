// S2P信号数据可视化编辑器
class S2PSignalEditor {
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
            s2pFile: document.getElementById('s2pFile'),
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
        this.elements.uploadArea.addEventListener('click', () => this.elements.s2pFile.click());
        this.elements.s2pFile.addEventListener('change', (e) => this.handleFileSelect(e));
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
        if (!file.name.toLowerCase().endsWith('.s2p')) {
            this.showError('请选择S2P格式的文件');
            return;
        }

        this.elements.fileName.textContent = file.name;
        this.elements.fileInfo.style.display = 'flex';

        // 读取文件内容
        const reader = new FileReader();
        reader.onload = (e) => {
            this.handleS2PData(e.target.result);
        };
        reader.onerror = () => {
            this.showError('文件读取失败');
        };
        reader.readAsText(file);
    }

    // 计算dB值：20*log10(abs(real*exp(img*pi/180*i)))
    calculateDB(real, img) {
        const angleRad = img * Math.PI / 180;
        const cosB = Math.cos(angleRad);
        const sinB = Math.sin(angleRad);
        const realPart = real * cosB;
        const imagPart = real * sinB;
        const magnitude = Math.sqrt(realPart * realPart + imagPart * imagPart);
        return 20 * Math.log10(magnitude);
    }

    // 处理S2P数据
    handleS2PData(content) {
        try {
            const lines = content.split('\n').filter(line => line.trim() !== '');
            
            if (lines.length === 0) {
                this.showError('文件为空');
                return;
            }

            // 分离头部信息和数据行
            const headerLines = [];
            const dataLines = [];
            
            for (const line of lines) {
                if (line.startsWith('!') || line.startsWith('#')) {
                    headerLines.push(line);
                } else {
                    dataLines.push(line);
                }
            }

            if (dataLines.length === 0) {
                this.showError('未找到数据行');
                return;
            }

            // 使用正则表达式解析数据行
            // 格式: hz, s11r, s11i, s12r, s12i, s21r, s21i, s22r, s22i
            const dataRegex = /^(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)\s+(-?\d+\.?\d*(?:[eE][+-]?\d+)?)$/;
            
            const hzValues = [];
            const s11dBValues = [];
            const s12dBValues = [];
            const s21dBValues = [];
            const s22dBValues = [];

            for (let i = 0; i < dataLines.length; i++) {
                const match = dataLines[i].trim().match(dataRegex);
                
                if (!match) {
                    console.warn(`第${i + 1}行数据格式不正确，已跳过: ${dataLines[i]}`);
                    continue;
                }

                const hz = parseFloat(match[1]);
                const s11r = parseFloat(match[2]);
                const s11i = parseFloat(match[3]);
                const s12r = parseFloat(match[4]);
                const s12i = parseFloat(match[5]);
                const s21r = parseFloat(match[6]);
                const s21i = parseFloat(match[7]);
                const s22r = parseFloat(match[8]);
                const s22i = parseFloat(match[9]);

                hzValues.push(hz);
                s11dBValues.push(this.calculateDB(s11r, s11i));
                s12dBValues.push(this.calculateDB(s12r, s12i));
                s21dBValues.push(this.calculateDB(s21r, s21i));
                s22dBValues.push(this.calculateDB(s22r, s22i));
            }

            if (hzValues.length === 0) {
                this.showError('没有有效的数据行');
                return;
            }

            // 保存原始数据和当前数据
            this.originalData = {
                headers: headerLines,
                hz: hzValues,
                s11: [...s11dBValues],
                s12: [...s12dBValues],
                s21: [...s21dBValues],
                s22: [...s22dBValues]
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
                        label: 'S11',
                        data: this.currentData.s11,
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
                        label: 'S12',
                        data: this.currentData.s12,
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
                    },
                    {
                        label: 'S21',
                        data: this.currentData.s21,
                        borderColor: 'rgb(237, 100, 166)',
                        backgroundColor: 'rgba(237, 100, 166, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: 'rgb(237, 100, 166)',
                        pointBorderColor: '#fff',
                        pointBorderWidth: 2
                    },
                    {
                        label: 'S22',
                        data: this.currentData.s22,
                        borderColor: 'rgb(35, 155, 86)',
                        backgroundColor: 'rgba(35, 155, 86, 0.1)',
                        borderWidth: 2,
                        fill: false,
                        tension: 0.1,
                        pointRadius: 4,
                        pointHoverRadius: 6,
                        pointBackgroundColor: 'rgb(35, 155, 86)',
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
                        text: 'S参数dB曲线',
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
                            text: 'dB'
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
            const sparamKeys = ['s11', 's12', 's21', 's22'];
            const sparamKey = sparamKeys[this.draggedDatasetIndex];
            this.currentData[sparamKey][this.draggedPointIndex] = dataY;
            
            // 更新最近编辑的数据点信息
            this.lastEditedPoint = {
                label: dataset.label,
                x: this.currentData.hz[this.draggedPointIndex],
                y: dataY
            };
            
            this.chart.update('none');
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
            this.elements.dataInfo.textContent = `(${label}, ${x}, ${y.toFixed(4)})`;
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
            // CSV格式：hz, s11, s12, s21, s22
            let csvContent = 'hz,s11,s12,s21,s22\n';
            
            for (let i = 0; i < this.currentData.hz.length; i++) {
                const row = [
                    this.currentData.hz[i],
                    this.currentData.s11[i].toFixed(6),
                    this.currentData.s12[i].toFixed(6),
                    this.currentData.s21[i].toFixed(6),
                    this.currentData.s22[i].toFixed(6)
                ].join(',');
                csvContent += row + '\n';
            }

            const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            const url = URL.createObjectURL(blob);
            
            link.setAttribute('href', url);
            link.setAttribute('download', 'edited_data.csv');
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
            this.chart.data.datasets[0].data = this.currentData.s11;
            this.chart.data.datasets[1].data = this.currentData.s12;
            this.chart.data.datasets[2].data = this.currentData.s21;
            this.chart.data.datasets[3].data = this.currentData.s22;
            this.chart.update();
        }
        
        this.updateDataInfo();
        this.showSuccess('数据已恢复为原始状态');
    }

    // 清除文件
    clearFile() {
        this.elements.s2pFile.value = '';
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
    new S2PSignalEditor();
});