"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import Link from "next/link"

interface AuditLog {
  ID: number
  username: string
  action: string
  target: string
  details: string
  ip: string
  timestamp: string
  CreatedAt: string
}

export default function AuditPage() {
  const router = useRouter()
  const [logs, setLogs] = useState<AuditLog[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchLogs()
  }, [router])

  const fetchLogs = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/audit-logs`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setLogs(data.data || [])
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to fetch logs")
    }
    setLoading(false)
  }

  const formatTime = (ts: string) => {
    const date = new Date(ts)
    return date.toLocaleString("id-ID", { 
      day: "2-digit", month: "short", year: "numeric",
      hour: "2-digit", minute: "2-digit", second: "2-digit"
    })
  }

  const getActionColor = (action: string) => {
    switch (action) {
      case "LOGIN": return "text-[#00d4ff]"
      case "UPDATE": return "text-[#ffcc00]"
      case "RESTART": return "text-[#ff00ff]"
      case "DELETE": return "text-[#ff3333]"
      default: return "text-[#00ff41]"
    }
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div>
          <Link href="/dashboard" className="text-2xl font-bold glow tracking-wider hover:opacity-80">SKYFORGE</Link>
          <div className="text-xs text-[#00ff41]/50">/ audit-log</div>
        </div>
      </header>

      <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30">
        <CardHeader>
          <CardTitle className="text-[#00ff41] flex items-center gap-2">
            <span className="text-[#ff00ff]">!</span> AUDIT LOG
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center text-[#00ff41]/50 py-8">Loading...</div>
          ) : logs.length === 0 ? (
            <div className="text-center text-[#00ff41]/50 py-8">No logs yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm font-mono">
                <thead>
                  <tr className="text-[#00ff41]/70 border-b border-[#00ff41]/20">
                    <th className="text-left py-2 px-3">TIME</th>
                    <th className="text-left py-2 px-3">USER</th>
                    <th className="text-left py-2 px-3">ACTION</th>
                    <th className="text-left py-2 px-3">TARGET</th>
                    <th className="text-left py-2 px-3">DETAILS</th>
                    <th className="text-left py-2 px-3">IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((log) => (
                    <tr key={log.ID} className="border-b border-[#00ff41]/10 hover:bg-[#00ff41]/5">
                      <td className="py-2 px-3 text-[#888]">{formatTime(log.CreatedAt || log.timestamp)}</td>
                      <td className="py-2 px-3">{log.username}</td>
                      <td className={`py-2 px-3 font-bold ${getActionColor(log.action)}`}>{log.action}</td>
                      <td className="py-2 px-3 text-[#00d4ff]">{log.target}</td>
                      <td className="py-2 px-3 text-[#888] max-w-xs truncate">{log.details}</td>
                      <td className="py-2 px-3 text-[#888]">{log.ip}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
