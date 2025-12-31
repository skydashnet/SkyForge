"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { toast } from "sonner"
import Link from "next/link"

export default function SitesPage() {
  const router = useRouter()
  const [sites, setSites] = useState<string[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchSites()
  }, [router])

  const fetchSites = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/config/sites`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setSites(data.data || [])
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to fetch sites")
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div>
          <Link href="/dashboard" className="text-2xl font-bold glow tracking-wider hover:opacity-80">SKYFORGE</Link>
          <div className="text-xs text-[#00ff41]/50">/ config / sites-enabled</div>
        </div>
      </header>

      <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30">
        <CardHeader>
          <CardTitle className="text-[#00ff41]">SITES-ENABLED</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center text-[#00ff41]/50">Loading...</div>
          ) : sites.length === 0 ? (
            <div className="text-center text-[#00ff41]/50">No sites found</div>
          ) : (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {sites.map((site) => (
                <Link key={site} href={`/config/sites/${site}`}>
                  <div className="p-4 bg-[#0a0a0a] border border-[#00ff41]/20 rounded hover:border-[#00ff41] hover:shadow-[0_0_15px_rgba(0,255,65,0.2)] transition-all duration-200 cursor-pointer group">
                    <div className="text-[#00ff41]/50 text-xs mb-1">&gt;</div>
                    <div className="text-sm group-hover:glow truncate">{site}</div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
