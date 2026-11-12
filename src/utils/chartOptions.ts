import type { ScreenChart } from '../stores/cases'

const palettes: Record<string, string[]> = {
  government: ['#29d9f5', '#4f8dff', '#37e7ab', '#ffc768', '#a18cff'],
  hospital: ['#30d9c4', '#58acff', '#ffc768', '#8f9dff', '#ff8b9b'],
  logistics: ['#ffbf63', '#39d5f7', '#6385ff', '#48dcba', '#fc8b74'],
}

/** 校验当前图表需要的数据结构，接口返回异常时继续保留上次成功数据。 */
export function validateChartData(type: ScreenChart['type'], data: any): void {
  if (type === 'bar' || type === 'line') {
    if (
      !data ||
      !Array.isArray(data.series) ||
      (!Array.isArray(data.xAxis) && !Array.isArray(data.yAxis))
    ) {
      throw new Error('柱状图和折线图需要包含 xAxis 或 yAxis，以及 series 数组')
    }
    return
  }
  if (type === 'gauge') {
    if (
      !data ||
      data.value === null ||
      data.value === undefined ||
      data.value === '' ||
      !Number.isFinite(Number(data.value))
    ) {
      throw new Error('仪表盘数据需要包含有效的 value 数值')
    }
    return
  }
  if (
    !Array.isArray(data) ||
    data.some(
      (item) =>
        !item ||
        typeof item.name !== 'string' ||
        item.value === null ||
        item.value === undefined ||
        item.value === '' ||
        !Number.isFinite(Number(item.value)),
    )
  ) {
    throw new Error('饼图和地图数据需要是包含 name 和 value 的数组')
  }
}

/** 模板样式与实时数据分开保存，编辑数值和刷新接口后仍使用最新数据。 */
export function getChartOption(
  chart: ScreenChart,
  theme = '',
): Record<string, any> {
  const colors = palettes[theme] || ['#3b82f6', '#10b981', '#f59e0b', '#8b5cf6']
  const option = chart.option || {}
  const seriesOptions = Array.isArray(option.series)
    ? option.series
    : option.series
      ? [option.series]
      : []
  const base: Record<string, any> = {
    backgroundColor: 'transparent',
    color: colors,
    textStyle: { fontFamily: 'Microsoft YaHei, sans-serif', color: '#a6bfd7' },
    tooltip: {
      trigger: 'axis',
      backgroundColor: '#071d32',
      borderColor: '#235471',
      textStyle: { color: '#e2f6ff' },
    },
    ...option,
  }

  if (chart.type === 'bar' || chart.type === 'line') {
    const horizontal = Array.isArray(chart.data?.yAxis)
    const categories = chart.data?.xAxis || chart.data?.yAxis || []
    const categoryAxis = {
      type: 'category',
      data: categories,
      axisLine: { lineStyle: { color: '#31516a' } },
      axisTick: { show: false },
      axisLabel: { color: '#a6bfd7', fontSize: 11 },
    }
    const valueAxis = {
      type: 'value',
      axisLabel: { color: '#839db5', fontSize: 10, hideOverlap: true },
      splitLine: { lineStyle: { color: '#19344c', type: 'dashed' } },
    }
    const values = Array.isArray(chart.data?.series) ? chart.data.series : []
    const datasets =
      values.length &&
      typeof values[0] === 'object' &&
      Array.isArray(values[0]?.data)
        ? values
        : [{ data: values }]
    return {
      ...base,
      grid: option.grid || {
        left: 16,
        right: 22,
        top: 25,
        bottom: 12,
        containLabel: true,
      },
      xAxis: {
        ...(horizontal ? valueAxis : categoryAxis),
        ...(option.xAxis || {}),
        ...(horizontal ? {} : { data: categories }),
      },
      yAxis: {
        ...(horizontal ? categoryAxis : valueAxis),
        ...(option.yAxis || {}),
        ...(horizontal ? { data: categories } : {}),
      },
      series: datasets.map((dataset: any, index: number) => ({
        type: chart.type,
        smooth: chart.type === 'line',
        symbolSize: 5,
        barMaxWidth: 24,
        itemStyle: {
          color: colors[index % colors.length],
          borderRadius: chart.type === 'bar' ? 3 : 0,
        },
        lineStyle: { width: 2.5 },
        ...(chart.type === 'line' ? { areaStyle: { opacity: 0.12 } } : {}),
        ...(seriesOptions[index] || seriesOptions[0] || {}),
        name: dataset.name || seriesOptions[index]?.name || chart.title,
        data: dataset.data,
      })),
    }
  }

  if (chart.type === 'pie') {
    return {
      ...base,
      tooltip: { ...base.tooltip, trigger: 'item' },
      legend: option.legend || {
        bottom: 5,
        left: 'center',
        textStyle: { color: '#9bb5ca', fontSize: 10 },
        itemWidth: 9,
        itemHeight: 9,
      },
      series: [
        {
          type: 'pie',
          radius: ['43%', '68%'],
          center: ['50%', '43%'],
          label: { show: false },
          labelLine: { show: false },
          itemStyle: { borderColor: '#0b2136', borderWidth: 3 },
          emphasis: { label: { show: true, color: '#ecfaff', fontSize: 14 } },
          ...(seriesOptions[0] || {}),
          data: Array.isArray(chart.data) ? chart.data : [],
        },
      ],
    }
  }

  if (chart.type === 'gauge') {
    return {
      ...base,
      tooltip: { ...base.tooltip, trigger: 'item' },
      series: [
        {
          type: 'gauge',
          startAngle: 210,
          endAngle: -30,
          radius: '90%',
          progress: { show: true, width: 12, roundCap: true },
          axisLine: { lineStyle: { width: 12, color: [[1, '#193b54']] } },
          axisTick: { show: false },
          splitLine: { show: false },
          axisLabel: { show: false },
          pointer: { show: false },
          title: { show: false },
          detail: {
            color: colors[0],
            fontSize: 28,
            offsetCenter: [0, '8%'],
            formatter: '{value}%',
          },
          itemStyle: { color: colors[0] },
          ...(seriesOptions[0] || {}),
          max: chart.data?.max || 100,
          data: [{ value: chart.data?.value ?? 0, name: chart.title }],
        },
      ],
    }
  }

  return {
    ...base,
    tooltip: { ...base.tooltip, trigger: 'item' },
    visualMap: option.visualMap || {
      min: 0,
      max: 2500,
      text: ['高', '低'],
      inRange: { color: ['#12344e', '#35bce9'] },
      textStyle: { color: '#a6bfd7' },
      left: 10,
      bottom: 15,
    },
    series: [
      {
        type: 'map',
        map: 'china',
        roam: true,
        itemStyle: { areaColor: '#173d57', borderColor: '#4b94bd' },
        ...(seriesOptions[0] || {}),
        data: Array.isArray(chart.data) ? chart.data : [],
      },
    ],
  }
}
