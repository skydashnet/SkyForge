"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { toast } from "sonner"
import Link from "next/link"
import { 
  FileText, 
  Settings, 
  Activity, 
  Cpu, 
  HardDrive,
  Hash, 
  RefreshCw,
  LogOut,
  FileArchive,
  HelpCircle,
  Code,
  FolderArchive,
  Wifi,
  BookOpen
} from "lucide-react"

interface ServiceStatus {
  active: boolean
  uptime: string
}

interface Resources {
  running: boolean
  pid?: string
  cpu?: string
  mem?: string
  rss?: string
  mem_total?: string
  cpu_cores?: string
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<{ username: string } | null>(null)
  const [status, setStatus] = useState<ServiceStatus | null>(null)
  const [resources, setResources] = useState<Resources | null>(null)
  const [loading, setLoading] = useState(true)
  const [restarting, setRestarting] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    const userData = localStorage.getItem("user")
    if (!token) { router.push("/"); return }
    if (userData) setUser(JSON.parse(userData))
    fetchData()
  }, [router])

  const fetchData = async () => {
    const token = localStorage.getItem("token")
    const headers = { Authorization: `Bearer ${token}` }
    try {
      const [statusRes, resourcesRes] = await Promise.all([
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/service/status`, { headers }),
        fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/service/resources`, { headers })
      ])
      const statusData = await statusRes.json()
      const resourcesData = await resourcesRes.json()
      if (statusData.status === "success") setStatus(statusData.data)
      if (resourcesData.status === "success") setResources(resourcesData.data)
    } catch { /* ignore */ }
    setLoading(false)
  }

  const handleRestart = async () => {
    if (!confirm("Restart FreeRADIUS service?")) return
    setRestarting(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/service/restart`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        toast.success("[OK] Service restarted")
        setTimeout(fetchData, 2000)
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Restart failed")
    }
    setRestarting(false)
  }

  const handleLogout = () => {
    localStorage.removeItem("token")
    localStorage.removeItem("user")
    router.push("/")
  }

  const formatMemory = (rss: string) => {
    const kb = parseInt(rss)
    if (kb > 1024) return `${(kb / 1024).toFixed(1)} MB`
    return `${kb} KB`
  }

  const configItems = [
    { name: "radiusd.conf", path: "/config/radiusd" },
    { name: "clients.conf", path: "/config/clients" },
    { name: "users", path: "/config/users" },
    { name: "mods-enabled", path: "/config/mods" },
    { name: "sites-enabled", path: "/config/sites" },
  ]

  const toolItems = [
    { name: "Live Logs", path: "/tools/logs", color: "#00d4ff", Icon: Activity },
    { name: "RadTest", path: "/tools/radtest", color: "#ff00ff", Icon: HelpCircle },
    { name: "Debug Mode", path: "/tools/debug", color: "#ffcc00", Icon: Code },
    { name: "Backups", path: "/tools/backups", color: "#00ff41", Icon: FolderArchive },
    { name: "NAS Clients", path: "/tools/clients", color: "#ff3333", Icon: Wifi },
    { name: "Dictionary", path: "/tools/dictionary", color: "#00d4ff", Icon: BookOpen },
  ]

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold glow tracking-wider">SKYFORGE</h1>
          <div className="text-xs text-[#00ff41]/50">root@skyforge:~#</div>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/settings">
            <Button variant="outline" size="sm" className="border-[#00ff41]/50 text-[#00ff41] gap-2">
              <Settings size={16} /> SETTINGS
            </Button>
          </Link>
          <Link href="/audit">
            <Button variant="outline" size="sm" className="border-[#ff00ff]/50 text-[#ff00ff] gap-2">
              <FileArchive size={16} /> AUDIT
            </Button>
          </Link>
          <span className="text-sm text-[#00ff41]/70">{user?.username}</span>
          <Button variant="outline" size="sm" onClick={handleLogout} className="border-[#ff3333]/50 text-[#ff3333] gap-2">
            <LogOut size={16} /> EXIT
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#00ff41]/70 flex items-center gap-2">
              <Activity size={16} /> SERVICE
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? <div className="text-[#00ff41]/50">...</div> : status ? (
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <div className={`w-3 h-3 rounded-full ${status.active ? "bg-[#00ff41] pulse" : "bg-[#ff3333]"}`} />
                  <span>{status.active ? "ACTIVE" : "DOWN"}</span>
                </div>
                <Button size="sm" onClick={handleRestart} disabled={restarting} className="w-full bg-[#ffcc00] text-black hover:bg-[#ffcc00]/80 gap-2">
                  <RefreshCw size={16} /> {restarting ? "..." : "RESTART"}
                </Button>
              </div>
            ) : <div className="text-[#ff3333]">N/A</div>}
          </CardContent>
        </Card>

        <Card className="bg-[#0f0f0f]/80 border-[#00d4ff]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#00d4ff]/70 flex items-center gap-2">
              <Cpu size={16} /> CPU
            </CardTitle>
          </CardHeader>
          <CardContent>
            {resources?.running ? (
              <><div className="text-2xl glow-cyan">{resources.cpu}%</div><div className="text-xs text-[#00d4ff]/50">{resources.cpu_cores} cores</div></>
            ) : <div className="text-[#888]">-</div>}
          </CardContent>
        </Card>

        <Card className="bg-[#0f0f0f]/80 border-[#ff00ff]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#ff00ff]/70 flex items-center gap-2">
              <HardDrive size={16} /> MEMORY
            </CardTitle>
          </CardHeader>
          <CardContent>
            {resources?.running ? (
              <><div className="text-2xl glow-magenta">{resources.rss ? formatMemory(resources.rss) : "-"}</div><div className="text-xs text-[#ff00ff]/50">{resources.mem}%</div></>
            ) : <div className="text-[#888]">-</div>}
          </CardContent>
        </Card>

        <Card className="bg-[#0f0f0f]/80 border-[#ffcc00]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#ffcc00]/70 flex items-center gap-2">
              <Hash size={16} /> PID
            </CardTitle>
          </CardHeader>
          <CardContent>
            {resources?.running ? <div className="text-2xl text-[#ffcc00]">{resources.pid}</div> : <div className="text-[#888]">-</div>}
          </CardContent>
        </Card>

        <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-[#00ff41]/70 flex items-center gap-2">
              <HardDrive size={16} /> TOTAL MEM
            </CardTitle>
          </CardHeader>
          <CardContent>
            {resources?.mem_total ? <div className="text-2xl">{resources.mem_total} MB</div> : <div className="text-[#888]">-</div>}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30">
          <CardHeader>
            <CardTitle className="text-[#00ff41] flex items-center gap-2">
              <FileText size={20} /> CONFIG FILES
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {configItems.map((item) => (
                <Link key={item.path} href={item.path}>
                  <div className="p-3 bg-[#0a0a0a] border border-[#00ff41]/20 rounded hover:border-[#00ff41] hover:shadow-[0_0_10px_rgba(0,255,65,0.3)] transition-all cursor-pointer text-sm">
                    {item.name}
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[#0f0f0f]/80 border-[#00d4ff]/30">
          <CardHeader>
            <CardTitle className="text-[#00d4ff] flex items-center gap-2">
              <Settings size={20} /> TOOLS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {toolItems.map((item) => (
                <Link key={item.path} href={item.path}>
                  <div className="p-3 bg-[#0a0a0a] border rounded hover:shadow-[0_0_10px_rgba(0,212,255,0.3)] transition-all cursor-pointer text-sm flex items-center gap-2" style={{ borderColor: `${item.color}33`, color: item.color }}>
                    <item.Icon size={18} /> {item.name}
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="text-xs text-[#00ff41]/30 text-center">SkyForge v1.0.0</div>
    </div>
  )
}
