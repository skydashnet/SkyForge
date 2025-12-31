"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import Link from "next/link"

interface Settings {
  radius_host: string
  radius_port: number
  radius_user: string
  radius_auth_method: string
  radius_password: string
  radius_key_path: string
  radius_config_path: string
  auto_backup: boolean
}

export default function SettingsPage() {
  const router = useRouter()
  const [settings, setSettings] = useState<Settings>({
    radius_host: "",
    radius_port: 22,
    radius_user: "root",
    radius_auth_method: "password",
    radius_password: "",
    radius_key_path: "",
    radius_config_path: "/etc/freeradius/3.0",
    auto_backup: true,
  })
  const [loading, setLoading] = useState(false)
  const [testing, setTesting] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchSettings()
  }, [router])

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/settings`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success" && data.data) {
        setSettings({ ...settings, ...data.data })
      }
    } catch { /* ignore */ }
  }

  const handleSave = async () => {
    setLoading(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/settings`, {
        method: "PUT",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify(settings),
      })
      const data = await res.json()
      if (data.status === "success") {
        toast.success("[OK] Settings saved")
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to save")
    }
    setLoading(false)
  }

  const handleTest = async () => {
    setTesting(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/settings/test`, {
        method: "POST",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        if (data.data?.freeradius) {
          toast.success(`[OK] Connected! FreeRADIUS: ${data.data.version || "detected"}`)
        } else {
          toast.warning("[WARN] SSH OK, FreeRADIUS not detected")
        }
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Connection failed")
    }
    setTesting(false)
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-8">
        <div>
          <Link href="/dashboard" className="text-2xl font-bold glow tracking-wider hover:opacity-80">SKYFORGE</Link>
          <div className="text-xs text-[#00ff41]/50">/ settings</div>
        </div>
      </header>

      <Card className="max-w-2xl mx-auto bg-[#0f0f0f]/80 border-[#00ff41]/30">
        <CardHeader>
          <CardTitle className="text-[#00ff41] flex items-center gap-2">
            <span className="text-[#00ff41]/50">#</span> RADIUS SERVER CONNECTION
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-xs text-[#00ff41]/70">HOST</Label>
              <Input
                value={settings.radius_host}
                onChange={(e) => setSettings({ ...settings, radius_host: e.target.value })}
                placeholder="192.168.1.100"
                className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-xs text-[#00ff41]/70">SSH PORT</Label>
              <Input
                type="number"
                value={settings.radius_port}
                onChange={(e) => setSettings({ ...settings, radius_port: parseInt(e.target.value) || 22 })}
                className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-[#00ff41]/70">SSH USER</Label>
            <Input
              value={settings.radius_user}
              onChange={(e) => setSettings({ ...settings, radius_user: e.target.value })}
              placeholder="root"
              className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono"
            />
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-[#00ff41]/70">AUTH METHOD</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={settings.radius_auth_method === "password"}
                  onChange={() => setSettings({ ...settings, radius_auth_method: "password" })}
                  className="accent-[#00ff41]"
                />
                <span className="text-sm">Password</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={settings.radius_auth_method === "key"}
                  onChange={() => setSettings({ ...settings, radius_auth_method: "key" })}
                  className="accent-[#00ff41]"
                />
                <span className="text-sm">SSH Key</span>
              </label>
            </div>
          </div>

          {settings.radius_auth_method === "password" ? (
            <div className="space-y-2">
              <Label className="text-xs text-[#00ff41]/70">PASSWORD</Label>
              <Input
                type="password"
                value={settings.radius_password}
                onChange={(e) => setSettings({ ...settings, radius_password: e.target.value })}
                placeholder="Leave empty to keep existing"
                className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono"
              />
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="text-xs text-[#00ff41]/70">SSH KEY PATH</Label>
              <Input
                value={settings.radius_key_path}
                onChange={(e) => setSettings({ ...settings, radius_key_path: e.target.value })}
                placeholder="/root/.ssh/id_rsa"
                className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono"
              />
            </div>
          )}

          <div className="space-y-2">
            <Label className="text-xs text-[#00ff41]/70">FREERADIUS CONFIG PATH</Label>
            <Input
              value={settings.radius_config_path}
              onChange={(e) => setSettings({ ...settings, radius_config_path: e.target.value })}
              placeholder="/etc/freeradius/3.0"
              className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono"
            />
            <div className="text-xs text-[#00ff41]/40 space-y-1">
              <div className="font-bold text-[#00d4ff]/60">Common paths by OS:</div>
              <div className="grid grid-cols-2 gap-x-4 pl-2">
                <span>Ubuntu/Debian:</span><span className="text-[#00ff41]/60">/etc/freeradius/3.0</span>
                <span>CentOS/RHEL:</span><span className="text-[#00ff41]/60">/etc/raddb</span>
                <span>Arch Linux:</span><span className="text-[#00ff41]/60">/etc/raddb</span>
                <span>FreeBSD:</span><span className="text-[#00ff41]/60">/usr/local/etc/raddb</span>
              </div>
            </div>
          </div>


          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.auto_backup}
              onChange={(e) => setSettings({ ...settings, auto_backup: e.target.checked })}
              className="accent-[#00ff41]"
            />
            <span className="text-sm">Auto backup before changes</span>
          </div>

          <div className="h-px bg-[#00ff41]/20" />

          <div className="flex gap-4">
            <Button
              onClick={handleTest}
              disabled={testing || !settings.radius_host}
              variant="outline"
              className="border-[#00d4ff]/50 text-[#00d4ff] hover:bg-[#00d4ff]/20"
            >
              {testing ? "TESTING..." : "TEST CONNECTION"}
            </Button>
            <Button
              onClick={handleSave}
              disabled={loading}
              className="bg-[#00ff41] text-[#0a0a0a] hover:bg-[#00ff41]/80"
            >
              {loading ? "SAVING..." : "SAVE SETTINGS"}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
