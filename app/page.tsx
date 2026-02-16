'use client'

import React, { useState, useEffect, useCallback, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { getSchedule, getScheduleLogs, pauseSchedule, resumeSchedule, triggerScheduleNow, cronToHuman, type Schedule, type ExecutionLog } from '@/lib/scheduler'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { FiTrendingUp, FiTrendingDown, FiActivity, FiBarChart2, FiClock, FiSettings, FiList, FiSearch, FiPlus, FiTrash2, FiPlay, FiMail, FiCalendar, FiCheck, FiAlertCircle, FiRefreshCw, FiChevronDown, FiChevronUp, FiLoader, FiGlobe, FiZap, FiFileText } from 'react-icons/fi'

// ===== CONSTANTS =====
const AGENT_ID = '69931edf25f124ed75877489'
const SCHEDULE_ID = '69931ee6399dfadeac377628'

// ===== INTERFACES =====
interface StockAnalysis {
  ticker: string
  company_name: string
  current_price: string
  change_percent: string
  change_direction: string
  open_price: string
  previous_close: string
  day_high: string
  day_low: string
  volume: string
  trend_note: string
}

interface TopMover {
  ticker: string
  change_percent: string
  price: string
}

interface AnalysisReport {
  id: string
  report_date: string
  summary: string
  top_gainer: TopMover
  top_loser: TopMover
  stock_analyses: StockAnalysis[]
  market_context: string
  email_status: string
  timestamp: string
}

interface WatchlistItem {
  ticker: string
  company_name: string
  date_added: string
}

interface AppSettings {
  email: string
  delivery_hour: number
  delivery_minute: number
  timezone: string
  schedule_enabled: boolean
}

// ===== TICKER DATA =====
const POPULAR_TICKERS: { ticker: string; name: string }[] = [
  { ticker: 'AAPL', name: 'Apple Inc' },
  { ticker: 'MSFT', name: 'Microsoft' },
  { ticker: 'GOOGL', name: 'Alphabet' },
  { ticker: 'AMZN', name: 'Amazon' },
  { ticker: 'TSLA', name: 'Tesla' },
  { ticker: 'META', name: 'Meta Platforms' },
  { ticker: 'NVDA', name: 'NVIDIA' },
  { ticker: 'JPM', name: 'JPMorgan Chase' },
  { ticker: 'V', name: 'Visa' },
  { ticker: 'JNJ', name: 'Johnson & Johnson' },
  { ticker: 'WMT', name: 'Walmart' },
  { ticker: 'PG', name: 'Procter & Gamble' },
  { ticker: 'UNH', name: 'UnitedHealth' },
  { ticker: 'HD', name: 'Home Depot' },
  { ticker: 'DIS', name: 'Walt Disney' },
  { ticker: 'MA', name: 'Mastercard' },
  { ticker: 'BAC', name: 'Bank of America' },
  { ticker: 'XOM', name: 'Exxon Mobil' },
  { ticker: 'PFE', name: 'Pfizer' },
  { ticker: 'KO', name: 'Coca-Cola' },
  { ticker: 'NFLX', name: 'Netflix' },
  { ticker: 'INTC', name: 'Intel' },
  { ticker: 'AMD', name: 'AMD' },
  { ticker: 'CRM', name: 'Salesforce' },
  { ticker: 'COST', name: 'Costco' },
]

const TIMEZONES = [
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Anchorage',
  'Pacific/Honolulu',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Asia/Shanghai',
  'Asia/Kolkata',
  'Australia/Sydney',
]

// ===== SAMPLE DATA =====
const SAMPLE_REPORT: AnalysisReport = {
  id: 'sample-1',
  report_date: 'February 14, 2026',
  summary: 'Markets showed mixed signals today with **tech stocks leading gains** while energy sectors pulled back. NVDA surged on strong AI demand forecasts, while XOM declined amid falling crude prices. Overall portfolio performance was positive with a net +1.2% weighted gain.',
  top_gainer: { ticker: 'NVDA', change_percent: '+4.82%', price: '$892.45' },
  top_loser: { ticker: 'XOM', change_percent: '-2.15%', price: '$104.30' },
  stock_analyses: [
    { ticker: 'NVDA', company_name: 'NVIDIA', current_price: '$892.45', change_percent: '+4.82%', change_direction: 'up', open_price: '$851.20', previous_close: '$851.40', day_high: '$895.00', day_low: '$848.50', volume: '42.3M', trend_note: 'Strong momentum driven by AI chip demand and analyst upgrades.' },
    { ticker: 'AAPL', company_name: 'Apple Inc', current_price: '$234.56', change_percent: '+1.23%', change_direction: 'up', open_price: '$231.80', previous_close: '$231.70', day_high: '$235.10', day_low: '$230.90', volume: '58.1M', trend_note: 'Steady gains on iPhone 17 production ramp-up rumors.' },
    { ticker: 'TSLA', company_name: 'Tesla', current_price: '$312.78', change_percent: '-0.85%', change_direction: 'down', open_price: '$315.40', previous_close: '$315.45', day_high: '$318.20', day_low: '$310.50', volume: '71.5M', trend_note: 'Slight pullback after recent rally; consolidation expected.' },
    { ticker: 'MSFT', company_name: 'Microsoft', current_price: '$445.90', change_percent: '+0.67%', change_direction: 'up', open_price: '$442.95', previous_close: '$442.90', day_high: '$447.20', day_low: '$441.80', volume: '22.8M', trend_note: 'Cloud revenue growth continues to support valuation.' },
    { ticker: 'XOM', company_name: 'Exxon Mobil', current_price: '$104.30', change_percent: '-2.15%', change_direction: 'down', open_price: '$106.55', previous_close: '$106.60', day_high: '$107.00', day_low: '$103.80', volume: '15.4M', trend_note: 'Crude oil price weakness pressuring energy sector broadly.' },
  ],
  market_context: 'The S&P 500 gained 0.45% while the Nasdaq Composite rose 0.92%. Fed minutes released today signaled continued patience on rate cuts, supporting growth stocks. Treasury yields dipped slightly with the 10-year at 4.18%.',
  email_status: 'Email report sent successfully to investor@example.com',
  timestamp: new Date().toISOString(),
}

const SAMPLE_WATCHLIST: WatchlistItem[] = [
  { ticker: 'AAPL', company_name: 'Apple Inc', date_added: '2026-01-15' },
  { ticker: 'NVDA', company_name: 'NVIDIA', date_added: '2026-01-15' },
  { ticker: 'TSLA', company_name: 'Tesla', date_added: '2026-01-20' },
  { ticker: 'MSFT', company_name: 'Microsoft', date_added: '2026-01-20' },
  { ticker: 'XOM', company_name: 'Exxon Mobil', date_added: '2026-02-01' },
]

// ===== MARKDOWN RENDERER =====
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### ')) return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## ')) return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# ')) return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* ')) return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line)) return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm leading-relaxed">{formatInline(line)}</p>
      })}
    </div>
  )
}

// ===== HELPER COMPONENTS =====

function LoadingSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Card key={i} className="shadow-md">
            <CardContent className="p-6">
              <Skeleton className="h-4 w-24 mb-3" />
              <Skeleton className="h-8 w-32 mb-2" />
              <Skeleton className="h-4 w-20" />
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="shadow-md">
        <CardContent className="p-6 space-y-3">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-5/6" />
        </CardContent>
      </Card>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <Card key={i} className="shadow-md">
            <CardContent className="p-6 space-y-2">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-8 w-24" />
              <Skeleton className="h-4 w-full" />
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  )
}

function StatusMessage({ type, message }: { type: 'success' | 'error' | 'info'; message: string }) {
  const styles = {
    success: 'bg-green-50 border-green-200 text-green-800',
    error: 'bg-red-50 border-red-200 text-red-800',
    info: 'bg-amber-50 border-amber-200 text-amber-800',
  }
  const icons = {
    success: <FiCheck className="w-4 h-4 flex-shrink-0" />,
    error: <FiAlertCircle className="w-4 h-4 flex-shrink-0" />,
    info: <FiActivity className="w-4 h-4 flex-shrink-0" />,
  }
  return (
    <div className={`flex items-center gap-2 px-4 py-3 rounded-lg border text-sm ${styles[type]}`}>
      {icons[type]}
      <span>{message}</span>
    </div>
  )
}

// ===== NAVIGATION ITEMS =====
type NavScreen = 'dashboard' | 'watchlist' | 'history' | 'settings'

const NAV_ITEMS: { key: NavScreen; label: string; icon: React.ReactNode }[] = [
  { key: 'dashboard', label: 'Dashboard', icon: <FiBarChart2 className="w-5 h-5" /> },
  { key: 'watchlist', label: 'Watchlist', icon: <FiList className="w-5 h-5" /> },
  { key: 'history', label: 'Report History', icon: <FiFileText className="w-5 h-5" /> },
  { key: 'settings', label: 'Settings', icon: <FiSettings className="w-5 h-5" /> },
]

// ===== MAIN PAGE =====
export default function Page() {
  // ----- Navigation -----
  const [activeScreen, setActiveScreen] = useState<NavScreen>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // ----- Sample Data Toggle -----
  const [showSampleData, setShowSampleData] = useState(false)

  // ----- Dashboard State -----
  const [latestReport, setLatestReport] = useState<AnalysisReport | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisError, setAnalysisError] = useState<string | null>(null)
  const [analysisSuccess, setAnalysisSuccess] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // ----- Watchlist State -----
  const [watchlist, setWatchlist] = useState<WatchlistItem[]>([])
  const [tickerSearch, setTickerSearch] = useState('')
  const [showSuggestions, setShowSuggestions] = useState(false)
  const searchRef = useRef<HTMLDivElement>(null)

  // ----- Report History State -----
  const [reports, setReports] = useState<AnalysisReport[]>([])
  const [expandedReportId, setExpandedReportId] = useState<string | null>(null)

  // ----- Settings State -----
  const [settings, setSettings] = useState<AppSettings>({
    email: '',
    delivery_hour: 7,
    delivery_minute: 0,
    timezone: 'America/New_York',
    schedule_enabled: true,
  })
  const [scheduleData, setScheduleData] = useState<Schedule | null>(null)
  const [scheduleLogs, setScheduleLogs] = useState<ExecutionLog[]>([])
  const [scheduleLoading, setScheduleLoading] = useState(false)
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [scheduleError, setScheduleError] = useState<string | null>(null)
  const [scheduleToggling, setScheduleToggling] = useState(false)

  // ----- Mounted ref for safe date rendering -----
  const [mounted, setMounted] = useState(false)

  // ===== EFFECTS =====

  // Load localStorage data on mount
  useEffect(() => {
    setMounted(true)
    try {
      const savedWatchlist = localStorage.getItem('stockpulse_watchlist')
      if (savedWatchlist) {
        const parsed = JSON.parse(savedWatchlist)
        if (Array.isArray(parsed)) setWatchlist(parsed)
      }
      const savedReports = localStorage.getItem('stockpulse_reports')
      if (savedReports) {
        const parsed = JSON.parse(savedReports)
        if (Array.isArray(parsed)) setReports(parsed)
      }
      const savedSettings = localStorage.getItem('stockpulse_settings')
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings)
        if (parsed && typeof parsed === 'object') setSettings(prev => ({ ...prev, ...parsed }))
      }
    } catch {
      // Silently handle parse errors
    }
  }, [])

  // Save watchlist to localStorage
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('stockpulse_watchlist', JSON.stringify(watchlist))
    }
  }, [watchlist, mounted])

  // Save reports to localStorage
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('stockpulse_reports', JSON.stringify(reports))
    }
  }, [reports, mounted])

  // Save settings to localStorage
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('stockpulse_settings', JSON.stringify(settings))
    }
  }, [settings, mounted])

  // Get latest report for dashboard
  useEffect(() => {
    if (reports.length > 0) {
      setLatestReport(reports[0])
    }
  }, [reports])

  // Fetch schedule data when settings screen is active
  useEffect(() => {
    if (activeScreen === 'settings') {
      fetchScheduleInfo()
    }
  }, [activeScreen])

  // Close suggestions on click outside
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // ===== AGENT CALL =====
  const runAnalysis = useCallback(async () => {
    const activeWatchlist = showSampleData ? SAMPLE_WATCHLIST : watchlist
    if (activeWatchlist.length === 0) {
      setAnalysisError('Please add stocks to your watchlist first.')
      return
    }

    setIsAnalyzing(true)
    setAnalysisError(null)
    setAnalysisSuccess(null)
    setActiveAgentId(AGENT_ID)

    try {
      const tickers = activeWatchlist.map(w => w.ticker).join(', ')
      const email = settings.email || 'user@example.com'
      const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
      const message = `Analyze the following stocks and send the report to ${email}: ${tickers}. Today's date is ${today}.`

      const result = await callAIAgent(message, AGENT_ID)

      if (result.success && result.response?.result) {
        const data = result.response.result
        const newReport: AnalysisReport = {
          id: `report-${Date.now()}`,
          report_date: data?.report_date || today,
          summary: data?.summary || 'No summary available',
          top_gainer: data?.top_gainer || { ticker: 'N/A', change_percent: '0%', price: '$0' },
          top_loser: data?.top_loser || { ticker: 'N/A', change_percent: '0%', price: '$0' },
          stock_analyses: Array.isArray(data?.stock_analyses) ? data.stock_analyses : [],
          market_context: data?.market_context || '',
          email_status: data?.email_status || 'Unknown',
          timestamp: new Date().toISOString(),
        }
        setLatestReport(newReport)
        setReports(prev => [newReport, ...prev])
        setAnalysisSuccess(`Analysis complete! ${newReport.email_status}`)
      } else {
        setAnalysisError(result.error || result.response?.message || 'Analysis failed. Please try again.')
      }
    } catch (err) {
      setAnalysisError('Network error occurred. Please check your connection and try again.')
    } finally {
      setIsAnalyzing(false)
      setActiveAgentId(null)
    }
  }, [watchlist, settings.email, showSampleData])

  // ===== SCHEDULE FUNCTIONS =====
  const fetchScheduleInfo = useCallback(async () => {
    setScheduleLoading(true)
    setScheduleError(null)
    try {
      const scheduleResult = await getSchedule(SCHEDULE_ID)
      if (scheduleResult.success && scheduleResult.schedule) {
        setScheduleData(scheduleResult.schedule)
        setSettings(prev => ({ ...prev, schedule_enabled: scheduleResult.schedule?.is_active ?? prev.schedule_enabled }))
      }
      const logsResult = await getScheduleLogs(SCHEDULE_ID, { limit: 5 })
      if (logsResult.success && Array.isArray(logsResult.executions)) {
        setScheduleLogs(logsResult.executions)
      }
    } catch {
      setScheduleError('Failed to load schedule information.')
    } finally {
      setScheduleLoading(false)
    }
  }, [])

  const toggleSchedule = useCallback(async () => {
    if (!scheduleData) return
    setScheduleToggling(true)
    setScheduleError(null)
    try {
      const result = scheduleData.is_active
        ? await pauseSchedule(SCHEDULE_ID)
        : await resumeSchedule(SCHEDULE_ID)
      if (result.success) {
        setScheduleData(prev => prev ? { ...prev, is_active: !prev.is_active } : prev)
        setSettings(prev => ({ ...prev, schedule_enabled: !scheduleData.is_active }))
      } else {
        setScheduleError(result.error || 'Failed to toggle schedule.')
      }
    } catch {
      setScheduleError('Failed to toggle schedule.')
    } finally {
      setScheduleToggling(false)
    }
  }, [scheduleData])

  const handleManualTrigger = useCallback(async () => {
    setScheduleError(null)
    try {
      const result = await triggerScheduleNow(SCHEDULE_ID)
      if (result.success) {
        setAnalysisSuccess('Schedule triggered! Report will be generated shortly.')
      } else {
        setScheduleError(result.error || 'Failed to trigger schedule.')
      }
    } catch {
      setScheduleError('Failed to trigger schedule.')
    }
  }, [])

  // ===== WATCHLIST FUNCTIONS =====
  const addToWatchlist = useCallback((ticker: string, name: string) => {
    if (watchlist.some(w => w.ticker === ticker)) return
    setWatchlist(prev => [...prev, { ticker, company_name: name, date_added: new Date().toISOString().split('T')[0] }])
    setTickerSearch('')
    setShowSuggestions(false)
  }, [watchlist])

  const removeFromWatchlist = useCallback((ticker: string) => {
    setWatchlist(prev => prev.filter(w => w.ticker !== ticker))
  }, [])

  const filteredTickers = tickerSearch.length > 0
    ? POPULAR_TICKERS.filter(t =>
        (t.ticker.toLowerCase().includes(tickerSearch.toLowerCase()) ||
        t.name.toLowerCase().includes(tickerSearch.toLowerCase())) &&
        !watchlist.some(w => w.ticker === t.ticker)
      )
    : []

  // ===== CURRENT DISPLAY DATA =====
  const displayReport = showSampleData ? SAMPLE_REPORT : latestReport
  const displayWatchlist = showSampleData ? SAMPLE_WATCHLIST : watchlist
  const displayReports = showSampleData ? [SAMPLE_REPORT] : reports

  // ===== FORMAT DATE SAFELY =====
  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A'
    try {
      return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
    } catch {
      return dateStr
    }
  }

  const formatDateTime = (dateStr: string) => {
    if (!dateStr) return 'N/A'
    try {
      return new Date(dateStr).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
    } catch {
      return dateStr
    }
  }

  // ===== RENDER SCREENS =====

  // ---------- DASHBOARD ----------
  function renderDashboard() {
    return (
      <div className="space-y-6">
        {/* Status Messages */}
        {analysisError && <StatusMessage type="error" message={analysisError} />}
        {analysisSuccess && <StatusMessage type="success" message={analysisSuccess} />}

        {/* Stat Cards Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Top Gainer Card */}
          <Card className="shadow-lg border-0 bg-gradient-to-br from-green-50 to-emerald-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-green-700 tracking-wide uppercase">Top Gainer</span>
                <div className="w-9 h-9 rounded-full bg-green-100 flex items-center justify-center">
                  <FiTrendingUp className="w-5 h-5 text-green-600" />
                </div>
              </div>
              {displayReport ? (
                <>
                  <p className="text-2xl font-bold text-green-800 font-serif">{displayReport.top_gainer?.ticker ?? 'N/A'}</p>
                  <p className="text-xl font-semibold text-green-600 mt-1">{displayReport.top_gainer?.change_percent ?? '0%'}</p>
                  <p className="text-sm text-green-700 mt-1">{displayReport.top_gainer?.price ?? '$0'}</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground mt-2">Run analysis to see data</p>
              )}
            </CardContent>
          </Card>

          {/* Top Loser Card */}
          <Card className="shadow-lg border-0 bg-gradient-to-br from-red-50 to-rose-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-red-700 tracking-wide uppercase">Top Loser</span>
                <div className="w-9 h-9 rounded-full bg-red-100 flex items-center justify-center">
                  <FiTrendingDown className="w-5 h-5 text-red-600" />
                </div>
              </div>
              {displayReport ? (
                <>
                  <p className="text-2xl font-bold text-red-800 font-serif">{displayReport.top_loser?.ticker ?? 'N/A'}</p>
                  <p className="text-xl font-semibold text-red-600 mt-1">{displayReport.top_loser?.change_percent ?? '0%'}</p>
                  <p className="text-sm text-red-700 mt-1">{displayReport.top_loser?.price ?? '$0'}</p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground mt-2">Run analysis to see data</p>
              )}
            </CardContent>
          </Card>

          {/* Portfolio Summary Card */}
          <Card className="shadow-lg border-0 bg-gradient-to-br from-amber-50 to-yellow-50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-amber-700 tracking-wide uppercase">Portfolio</span>
                <div className="w-9 h-9 rounded-full bg-amber-100 flex items-center justify-center">
                  <FiActivity className="w-5 h-5 text-amber-600" />
                </div>
              </div>
              {displayReport ? (
                <>
                  <p className="text-2xl font-bold text-amber-800 font-serif">{Array.isArray(displayReport?.stock_analyses) ? displayReport.stock_analyses.length : 0} Stocks</p>
                  <p className="text-sm text-amber-700 mt-1">Analyzed on {displayReport?.report_date ?? 'N/A'}</p>
                  <Badge variant="outline" className="mt-2 text-xs border-amber-300 text-amber-700">{displayReport?.email_status ?? 'Unknown'}</Badge>
                </>
              ) : (
                <>
                  <p className="text-2xl font-bold text-amber-800 font-serif">{displayWatchlist.length} Stocks</p>
                  <p className="text-sm text-muted-foreground mt-1">In your watchlist</p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Run Analysis CTA */}
        <Card className="shadow-lg border-0 bg-gradient-to-r from-primary/5 to-accent/5">
          <CardContent className="p-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold font-serif text-foreground">Run Stock Analysis</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  Analyze {displayWatchlist.length > 0 ? `${displayWatchlist.length} stocks` : 'your watchlist'} and receive a detailed report
                </p>
                {mounted && displayReport && (
                  <div className="flex items-center gap-2 mt-2">
                    <FiClock className="w-3.5 h-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">Last run: {formatDateTime(displayReport.timestamp)}</span>
                  </div>
                )}
              </div>
              <Button
                onClick={runAnalysis}
                disabled={isAnalyzing || (displayWatchlist.length === 0 && !showSampleData)}
                className="bg-primary hover:bg-primary/90 text-primary-foreground px-6 py-2.5 shadow-md transition-all duration-300 hover:shadow-lg"
                size="lg"
              >
                {isAnalyzing ? (
                  <><FiLoader className="w-4 h-4 animate-spin mr-2" />Analyzing...</>
                ) : (
                  <><FiZap className="w-4 h-4 mr-2" />Run Analysis Now</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Loading State */}
        {isAnalyzing && <LoadingSkeleton />}

        {/* Latest Report Preview */}
        {!isAnalyzing && displayReport && (
          <div className="space-y-5">
            {/* Summary Section */}
            <Card className="shadow-lg">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-serif">Market Summary</CardTitle>
                  <Badge variant="secondary" className="text-xs">{displayReport.report_date}</Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-foreground leading-relaxed">{renderMarkdown(displayReport.summary ?? '')}</div>
              </CardContent>
            </Card>

            {/* Market Context */}
            {displayReport.market_context && (
              <Card className="shadow-md">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base font-serif flex items-center gap-2">
                    <FiGlobe className="w-4 h-4 text-primary" />
                    Market Context
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-foreground leading-relaxed">{renderMarkdown(displayReport.market_context)}</div>
                </CardContent>
              </Card>
            )}

            {/* Stock Analysis Cards */}
            {Array.isArray(displayReport?.stock_analyses) && displayReport.stock_analyses.length > 0 && (
              <div>
                <h3 className="text-base font-semibold font-serif mb-4 text-foreground">Detailed Stock Analysis</h3>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {displayReport.stock_analyses.map((stock, idx) => {
                    const isUp = stock?.change_direction === 'up'
                    return (
                      <Card key={stock?.ticker ?? idx} className="shadow-md hover:shadow-lg transition-shadow duration-300">
                        <CardContent className="p-5">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="text-lg font-bold font-serif text-foreground">{stock?.ticker ?? 'N/A'}</span>
                                <Badge variant={isUp ? 'secondary' : 'destructive'} className={`text-xs ${isUp ? 'bg-green-100 text-green-800 border-green-200' : 'bg-red-100 text-red-800 border-red-200'}`}>
                                  {isUp ? <FiTrendingUp className="w-3 h-3 mr-1" /> : <FiTrendingDown className="w-3 h-3 mr-1" />}
                                  {stock?.change_percent ?? '0%'}
                                </Badge>
                              </div>
                              <p className="text-sm text-muted-foreground">{stock?.company_name ?? ''}</p>
                            </div>
                            <span className="text-xl font-bold text-foreground">{stock?.current_price ?? '$0'}</span>
                          </div>

                          <div className="grid grid-cols-2 gap-x-4 gap-y-2 mb-3">
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Open</span>
                              <span className="font-medium text-foreground">{stock?.open_price ?? 'N/A'}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Prev Close</span>
                              <span className="font-medium text-foreground">{stock?.previous_close ?? 'N/A'}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Day High</span>
                              <span className="font-medium text-green-700">{stock?.day_high ?? 'N/A'}</span>
                            </div>
                            <div className="flex justify-between text-xs">
                              <span className="text-muted-foreground">Day Low</span>
                              <span className="font-medium text-red-700">{stock?.day_low ?? 'N/A'}</span>
                            </div>
                            <div className="flex justify-between text-xs col-span-2">
                              <span className="text-muted-foreground">Volume</span>
                              <span className="font-medium text-foreground">{stock?.volume ?? 'N/A'}</span>
                            </div>
                          </div>

                          {stock?.trend_note && (
                            <div className="bg-muted/50 rounded-lg p-3 mt-2">
                              <p className="text-xs text-muted-foreground leading-relaxed">{stock.trend_note}</p>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Empty State */}
        {!isAnalyzing && !displayReport && (
          <Card className="shadow-md">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-full bg-muted mx-auto flex items-center justify-center mb-4">
                <FiBarChart2 className="w-8 h-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold font-serif text-foreground mb-2">No Reports Yet</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto leading-relaxed">
                Add stocks to your watchlist and click &quot;Run Analysis Now&quot; to get your first daily stock report with price movements, trends, and insights.
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => setActiveScreen('watchlist')}
              >
                <FiPlus className="w-4 h-4 mr-2" />
                Set Up Watchlist
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    )
  }

  // ---------- WATCHLIST ----------
  function renderWatchlist() {
    return (
      <div className="space-y-6">
        {/* Search and Add */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-serif">Add Stocks</CardTitle>
            <CardDescription>Search for stocks by ticker symbol or company name</CardDescription>
          </CardHeader>
          <CardContent>
            <div ref={searchRef} className="relative">
              <div className="flex items-center gap-2">
                <div className="relative flex-1">
                  <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search ticker or company (e.g., AAPL, Apple)..."
                    value={tickerSearch}
                    onChange={(e) => {
                      setTickerSearch(e.target.value)
                      setShowSuggestions(true)
                    }}
                    onFocus={() => setShowSuggestions(true)}
                    className="pl-10"
                  />
                </div>
              </div>

              {/* Suggestions Dropdown */}
              {showSuggestions && filteredTickers.length > 0 && (
                <div className="absolute z-50 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-lg max-h-64 overflow-y-auto">
                  {filteredTickers.map((t) => (
                    <button
                      key={t.ticker}
                      onClick={() => addToWatchlist(t.ticker, t.name)}
                      className="flex items-center justify-between w-full px-4 py-3 text-sm hover:bg-muted/50 transition-colors text-left"
                    >
                      <div>
                        <span className="font-semibold text-foreground">{t.ticker}</span>
                        <span className="text-muted-foreground ml-2">{t.name}</span>
                      </div>
                      <FiPlus className="w-4 h-4 text-primary" />
                    </button>
                  ))}
                </div>
              )}
              {showSuggestions && tickerSearch.length > 0 && filteredTickers.length === 0 && (
                <div className="absolute z-50 top-full mt-1 w-full bg-card border border-border rounded-lg shadow-lg p-4">
                  <p className="text-sm text-muted-foreground text-center">No matching stocks found. Try a different search term.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Watchlist Table */}
        <Card className="shadow-lg">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-serif">Your Watchlist</CardTitle>
                <CardDescription>{displayWatchlist.length} stock{displayWatchlist.length !== 1 ? 's' : ''} tracked</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {displayWatchlist.length === 0 ? (
              <div className="py-12 text-center">
                <div className="w-14 h-14 rounded-full bg-muted mx-auto flex items-center justify-center mb-3">
                  <FiList className="w-7 h-7 text-muted-foreground" />
                </div>
                <h4 className="font-semibold text-foreground mb-1">No Stocks Added</h4>
                <p className="text-sm text-muted-foreground">Search and add tickers above to build your watchlist.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Table Header */}
                <div className="grid grid-cols-12 gap-3 px-4 py-2 text-xs font-medium text-muted-foreground tracking-wide uppercase">
                  <span className="col-span-2">Ticker</span>
                  <span className="col-span-5">Company</span>
                  <span className="col-span-3">Date Added</span>
                  <span className="col-span-2 text-right">Action</span>
                </div>
                <Separator />
                <ScrollArea className="max-h-96">
                  {displayWatchlist.map((item) => (
                    <div key={item.ticker} className="grid grid-cols-12 gap-3 px-4 py-3 items-center hover:bg-muted/30 rounded-lg transition-colors">
                      <span className="col-span-2 font-bold text-foreground font-serif">{item.ticker}</span>
                      <span className="col-span-5 text-sm text-foreground">{item.company_name}</span>
                      <span className="col-span-3 text-sm text-muted-foreground">{mounted ? formatDate(item.date_added) : item.date_added}</span>
                      <div className="col-span-2 text-right">
                        {!showSampleData && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeFromWatchlist(item.ticker)}
                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </ScrollArea>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ---------- REPORT HISTORY ----------
  function renderHistory() {
    return (
      <div className="space-y-6">
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-serif">Report History</CardTitle>
            <CardDescription>Browse your past daily stock analysis reports</CardDescription>
          </CardHeader>
          <CardContent>
            {displayReports.length === 0 ? (
              <div className="py-12 text-center">
                <div className="w-14 h-14 rounded-full bg-muted mx-auto flex items-center justify-center mb-3">
                  <FiFileText className="w-7 h-7 text-muted-foreground" />
                </div>
                <h4 className="font-semibold text-foreground mb-1">No Reports Available</h4>
                <p className="text-sm text-muted-foreground">Run your first stock analysis from the Dashboard to see reports here.</p>
                <Button variant="outline" className="mt-4" onClick={() => setActiveScreen('dashboard')}>
                  <FiBarChart2 className="w-4 h-4 mr-2" />
                  Go to Dashboard
                </Button>
              </div>
            ) : (
              <ScrollArea className="max-h-[600px]">
                <div className="space-y-3">
                  {displayReports.map((report) => {
                    const isExpanded = expandedReportId === report.id
                    return (
                      <Card key={report.id} className="shadow-sm hover:shadow-md transition-shadow duration-200">
                        <button
                          className="w-full text-left"
                          onClick={() => setExpandedReportId(isExpanded ? null : report.id)}
                        >
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                                  <FiFileText className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                  <h4 className="font-semibold text-foreground text-sm">{report.report_date}</h4>
                                  <p className="text-xs text-muted-foreground line-clamp-1 max-w-md">{(report.summary ?? '').replace(/\*\*/g, '').slice(0, 100)}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-3">
                                <div className="hidden sm:flex items-center gap-2">
                                  <Badge className="text-xs bg-green-100 text-green-800 border-green-200">{report.top_gainer?.ticker ?? 'N/A'} {report.top_gainer?.change_percent ?? ''}</Badge>
                                  <Badge className="text-xs bg-red-100 text-red-800 border-red-200">{report.top_loser?.ticker ?? 'N/A'} {report.top_loser?.change_percent ?? ''}</Badge>
                                </div>
                                {isExpanded ? <FiChevronUp className="w-4 h-4 text-muted-foreground" /> : <FiChevronDown className="w-4 h-4 text-muted-foreground" />}
                              </div>
                            </div>
                          </CardContent>
                        </button>

                        {isExpanded && (
                          <div className="px-4 pb-4 space-y-4 border-t border-border pt-4">
                            {/* Summary */}
                            <div>
                              <h5 className="text-sm font-semibold text-foreground mb-2">Summary</h5>
                              <div className="text-foreground">{renderMarkdown(report.summary ?? '')}</div>
                            </div>

                            {/* Market Context */}
                            {report.market_context && (
                              <div>
                                <h5 className="text-sm font-semibold text-foreground mb-2 flex items-center gap-2">
                                  <FiGlobe className="w-3.5 h-3.5" /> Market Context
                                </h5>
                                <div className="text-foreground">{renderMarkdown(report.market_context)}</div>
                              </div>
                            )}

                            {/* Movers */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="bg-green-50 rounded-lg p-3">
                                <p className="text-xs font-medium text-green-700 mb-1">Top Gainer</p>
                                <p className="font-bold text-green-800 font-serif">{report.top_gainer?.ticker ?? 'N/A'}</p>
                                <p className="text-sm text-green-700">{report.top_gainer?.change_percent ?? '0%'} at {report.top_gainer?.price ?? '$0'}</p>
                              </div>
                              <div className="bg-red-50 rounded-lg p-3">
                                <p className="text-xs font-medium text-red-700 mb-1">Top Loser</p>
                                <p className="font-bold text-red-800 font-serif">{report.top_loser?.ticker ?? 'N/A'}</p>
                                <p className="text-sm text-red-700">{report.top_loser?.change_percent ?? '0%'} at {report.top_loser?.price ?? '$0'}</p>
                              </div>
                            </div>

                            {/* Stock Analyses */}
                            {Array.isArray(report?.stock_analyses) && report.stock_analyses.length > 0 && (
                              <div>
                                <h5 className="text-sm font-semibold text-foreground mb-2">Stock Details</h5>
                                <div className="space-y-2">
                                  {report.stock_analyses.map((stock, sidx) => {
                                    const isUp = stock?.change_direction === 'up'
                                    return (
                                      <div key={stock?.ticker ?? sidx} className="flex items-center justify-between py-2 px-3 bg-muted/30 rounded-lg">
                                        <div className="flex items-center gap-3">
                                          <span className="font-bold text-sm text-foreground">{stock?.ticker ?? 'N/A'}</span>
                                          <span className="text-xs text-muted-foreground">{stock?.company_name ?? ''}</span>
                                        </div>
                                        <div className="flex items-center gap-3">
                                          <span className="text-sm font-medium text-foreground">{stock?.current_price ?? '$0'}</span>
                                          <Badge className={`text-xs ${isUp ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                                            {isUp ? <FiTrendingUp className="w-3 h-3 mr-1" /> : <FiTrendingDown className="w-3 h-3 mr-1" />}
                                            {stock?.change_percent ?? '0%'}
                                          </Badge>
                                        </div>
                                      </div>
                                    )
                                  })}
                                </div>
                              </div>
                            )}

                            {/* Email Status */}
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <FiMail className="w-3.5 h-3.5" />
                              <span>{report.email_status ?? 'Unknown'}</span>
                            </div>
                          </div>
                        )}
                      </Card>
                    )
                  })}
                </div>
              </ScrollArea>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // ---------- SETTINGS ----------
  function renderSettings() {
    return (
      <div className="space-y-6">
        {/* Status Messages */}
        {settingsSaved && <StatusMessage type="success" message="Settings saved successfully." />}
        {scheduleError && <StatusMessage type="error" message={scheduleError} />}
        {analysisSuccess && <StatusMessage type="success" message={analysisSuccess} />}

        {/* Email Settings */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-serif flex items-center gap-2">
              <FiMail className="w-5 h-5 text-primary" />
              Email Delivery
            </CardTitle>
            <CardDescription>Configure where your daily reports are sent</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-sm font-medium mb-2 block">Recipient Email</Label>
              <Input
                type="email"
                placeholder="investor@example.com"
                value={settings.email}
                onChange={(e) => setSettings(prev => ({ ...prev, email: e.target.value }))}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label className="text-sm font-medium mb-2 block">Hour (24h)</Label>
                <Select
                  value={String(settings.delivery_hour)}
                  onValueChange={(val) => setSettings(prev => ({ ...prev, delivery_hour: parseInt(val, 10) }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 24 }, (_, i) => (
                      <SelectItem key={i} value={String(i)}>{String(i).padStart(2, '0')}:00</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium mb-2 block">Minute</Label>
                <Select
                  value={String(settings.delivery_minute)}
                  onValueChange={(val) => setSettings(prev => ({ ...prev, delivery_minute: parseInt(val, 10) }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {[0, 15, 30, 45].map((m) => (
                      <SelectItem key={m} value={String(m)}>{String(m).padStart(2, '0')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-sm font-medium mb-2 block">Timezone</Label>
                <Select
                  value={settings.timezone}
                  onValueChange={(val) => setSettings(prev => ({ ...prev, timezone: val }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>{tz.replace(/_/g, ' ')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={() => {
                setSettingsSaved(true)
                setTimeout(() => setSettingsSaved(false), 3000)
              }}
              className="bg-primary text-primary-foreground"
            >
              <FiCheck className="w-4 h-4 mr-2" />
              Save Settings
            </Button>
          </CardContent>
        </Card>

        {/* Schedule Management */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-lg font-serif flex items-center gap-2">
              <FiCalendar className="w-5 h-5 text-primary" />
              Schedule Management
            </CardTitle>
            <CardDescription>Manage your automated daily report schedule</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {scheduleLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-8 w-48" />
              </div>
            ) : (
              <>
                {/* Schedule Status */}
                <div className="flex items-center justify-between p-4 bg-muted/40 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className={`w-3 h-3 rounded-full ${scheduleData?.is_active ? 'bg-green-500' : 'bg-red-400'}`} />
                    <div>
                      <p className="font-medium text-foreground text-sm">
                        Schedule is {scheduleData?.is_active ? 'Active' : 'Paused'}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {scheduleData?.cron_expression ? cronToHuman(scheduleData.cron_expression) : 'Every day at 7:00'} ({scheduleData?.timezone ?? 'America/New_York'})
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="schedule-toggle" className="text-sm text-muted-foreground">
                      {scheduleToggling ? 'Updating...' : (scheduleData?.is_active ? 'Active' : 'Paused')}
                    </Label>
                    <Switch
                      id="schedule-toggle"
                      checked={scheduleData?.is_active ?? false}
                      onCheckedChange={toggleSchedule}
                      disabled={scheduleToggling || !scheduleData}
                    />
                  </div>
                </div>

                {/* Schedule Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Next Run</p>
                    <p className="text-sm font-medium text-foreground">
                      {scheduleData?.next_run_time ? (mounted ? formatDateTime(scheduleData.next_run_time) : 'Loading...') : 'Not scheduled'}
                    </p>
                  </div>
                  <div className="p-3 bg-muted/20 rounded-lg">
                    <p className="text-xs text-muted-foreground mb-1">Last Run</p>
                    <p className="text-sm font-medium text-foreground">
                      {scheduleData?.last_run_at ? (mounted ? formatDateTime(scheduleData.last_run_at) : 'Loading...') : 'Never'}
                    </p>
                    {scheduleData?.last_run_success !== null && scheduleData?.last_run_success !== undefined && (
                      <Badge variant={scheduleData.last_run_success ? 'secondary' : 'destructive'} className="mt-1 text-xs">
                        {scheduleData.last_run_success ? 'Succeeded' : 'Failed'}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex gap-3">
                  <Button variant="outline" onClick={handleManualTrigger} className="flex-1">
                    <FiPlay className="w-4 h-4 mr-2" />
                    Trigger Now
                  </Button>
                  <Button variant="outline" onClick={fetchScheduleInfo}>
                    <FiRefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Execution History */}
        <Card className="shadow-lg">
          <CardHeader>
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <FiClock className="w-4 h-4 text-primary" />
              Recent Executions
            </CardTitle>
          </CardHeader>
          <CardContent>
            {scheduleLogs.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-6">No recent executions found.</p>
            ) : (
              <div className="space-y-2">
                {scheduleLogs.map((log) => (
                  <div key={log.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className={`w-2.5 h-2.5 rounded-full ${log.success ? 'bg-green-500' : 'bg-red-500'}`} />
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {mounted ? formatDateTime(log.executed_at) : 'Loading...'}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Attempt {log.attempt ?? 1} of {log.max_attempts ?? 1}
                        </p>
                      </div>
                    </div>
                    <Badge variant={log.success ? 'secondary' : 'destructive'} className="text-xs">
                      {log.success ? 'Success' : 'Failed'}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Agent Info */}
        <Card className="shadow-md">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-serif flex items-center gap-2">
              <FiZap className="w-4 h-4 text-primary" />
              Agent Info
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Agent</span>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">Stock Analysis Agent</span>
                  <div className={`w-2 h-2 rounded-full ${activeAgentId === AGENT_ID ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40'}`} />
                </div>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Purpose</span>
                <span className="text-sm text-foreground text-right max-w-xs">Fetches stock prices, compiles reports, sends via email</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Agent ID</span>
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-muted-foreground">{AGENT_ID}</code>
              </div>
              <Separator />
              <div className="flex items-center justify-between py-2">
                <span className="text-sm text-muted-foreground">Schedule ID</span>
                <code className="text-xs bg-muted px-2 py-1 rounded font-mono text-muted-foreground">{SCHEDULE_ID}</code>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // ===== MAIN RENDER =====
  return (
    <div className="flex h-screen bg-background overflow-hidden">
      {/* Sidebar */}
      <aside className={`${sidebarCollapsed ? 'w-16' : 'w-64'} flex-shrink-0 bg-card border-r border-border flex flex-col transition-all duration-300`}>
        {/* Logo */}
        <div className="p-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
              <FiBarChart2 className="w-5 h-5 text-primary-foreground" />
            </div>
            {!sidebarCollapsed && (
              <div>
                <h1 className="text-lg font-bold font-serif text-foreground tracking-wide">StockPulse</h1>
                <p className="text-[10px] text-muted-foreground tracking-widest uppercase">Daily Analysis</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map((item) => {
            const isActive = activeScreen === item.key
            return (
              <button
                key={item.key}
                onClick={() => setActiveScreen(item.key)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${isActive ? 'bg-primary text-primary-foreground shadow-md' : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground'}`}
              >
                {item.icon}
                {!sidebarCollapsed && <span>{item.label}</span>}
              </button>
            )
          })}
        </nav>

        {/* Sidebar Toggle */}
        <div className="p-3 border-t border-border">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs text-muted-foreground hover:bg-muted/50 transition-colors"
          >
            {sidebarCollapsed ? <FiChevronDown className="w-4 h-4 rotate-[-90deg]" /> : <FiChevronUp className="w-4 h-4 rotate-[-90deg]" />}
            {!sidebarCollapsed && <span>Collapse</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar */}
        <header className="h-14 border-b border-border bg-card flex items-center justify-between px-6 flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold font-serif text-foreground">
              {NAV_ITEMS.find(n => n.key === activeScreen)?.label ?? 'Dashboard'}
            </h2>
            {activeAgentId && (
              <Badge variant="outline" className="text-xs animate-pulse">
                <FiLoader className="w-3 h-3 mr-1 animate-spin" />
                Agent Active
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={showSampleData}
              onCheckedChange={setShowSampleData}
            />
          </div>
        </header>

        {/* Content Area */}
        <ScrollArea className="flex-1">
          <div className="p-6 max-w-5xl mx-auto">
            {activeScreen === 'dashboard' && renderDashboard()}
            {activeScreen === 'watchlist' && renderWatchlist()}
            {activeScreen === 'history' && renderHistory()}
            {activeScreen === 'settings' && renderSettings()}
          </div>
        </ScrollArea>
      </main>
    </div>
  )
}
