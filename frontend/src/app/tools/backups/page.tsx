"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import Link from "next/link"
import { ArrowLeft, RefreshCw, FolderArchive, RotateCcw } from "lucide-react"

interface Backup {
  name: string
  path: string
  date: string
  size: string
}

export default function BackupsPage() {
  const router = useRouter()
  const [backups, setBackups] = useState<Backup[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchBackups()
  }, [router])

  const fetchBackups = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/backups`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setBackups(data.data || [])
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  const handleRestore = async (path: string) => {
    if (!confirm(`Restore backup: ${path}?`)) return
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/backups/restore`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify({ path }),
      })
      const data = await res.json()
      if (data.status === "success") {
        toast.success("[OK] Backup restored")
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Restore failed")
    }
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="border-[#00ff41]/50 text-[#00ff41] gap-2">
              <ArrowLeft size={16} /> BACK
            </Button>
          </Link>
          <div>
            <span className="text-xl font-bold glow tracking-wider">SKYFORGE</span>
            <div className="text-xs text-[#00ff41]/50">/ tools / backups</div>
          </div>
        </div>
        <Button onClick={fetchBackups} variant="outline" size="sm" className="border-[#00ff41]/50 text-[#00ff41] gap-2">
          <RefreshCw size={16} /> REFRESH
        </Button>
      </header>

      <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30">
        <CardHeader>
          <CardTitle className="text-[#00ff41] flex items-center gap-2">
            <FolderArchive size={20} /> BACKUP FILES
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center text-[#00ff41]/50 py-8">Loading...</div>
          ) : backups.length === 0 ? (
            <div className="text-center text-[#00ff41]/50 py-8">No backups found. Backups are created automatically when you edit config files.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm font-mono">
                <thead>
                  <tr className="text-[#00ff41]/70 border-b border-[#00ff41]/20">
                    <th className="text-left py-2 px-3">FILE</th>
                    <th className="text-left py-2 px-3">DATE</th>
                    <th className="text-left py-2 px-3">SIZE</th>
                    <th className="text-right py-2 px-3">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {backups.map((backup, i) => (
                    <tr key={i} className="border-b border-[#00ff41]/10 hover:bg-[#00ff41]/5">
                      <td className="py-2 px-3 text-[#00d4ff]">{backup.name}</td>
                      <td className="py-2 px-3 text-[#888]">{backup.date}</td>
                      <td className="py-2 px-3 text-[#888]">{backup.size}</td>
                      <td className="py-2 px-3 text-right">
                        <Button onClick={() => handleRestore(backup.path)} size="sm" variant="outline" className="border-[#ffcc00]/50 text-[#ffcc00] gap-2">
                          <RotateCcw size={14} /> RESTORE
                        </Button>
                      </td>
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
