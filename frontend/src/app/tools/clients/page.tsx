"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { toast } from "sonner"
import Link from "next/link"
import { ArrowLeft, Wifi, Plus, Trash2 } from "lucide-react"

interface NASClient {
  name: string
  ip: string
  secret: string
  shortname: string
}

export default function NASClientsPage() {
  const router = useRouter()
  const [clients, setClients] = useState<NASClient[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ name: "", ip: "", secret: "", shortname: "" })
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem("token")
    if (!token) { router.push("/"); return }
    fetchClients()
  }, [router])

  const fetchClients = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/nas-clients`, {
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        setClients(data.data || [])
      }
    } catch { /* ignore */ }
    setLoading(false)
  }

  const handleAdd = async () => {
    if (!form.name || !form.ip || !form.secret) {
      toast.error("[ERR] Name, IP, and Secret required")
      return
    }
    setSaving(true)
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/nas-clients`, {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          Authorization: `Bearer ${localStorage.getItem("token")}` 
        },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (data.status === "success") {
        toast.success("[OK] Client added")
        setForm({ name: "", ip: "", secret: "", shortname: "" })
        setShowForm(false)
        fetchClients()
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to add client")
    }
    setSaving(false)
  }

  const handleDelete = async (name: string) => {
    if (!confirm(`Delete client: ${name}?`)) return
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tools/nas-clients/${name}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${localStorage.getItem("token")}` }
      })
      const data = await res.json()
      if (data.status === "success") {
        toast.success("[OK] Client deleted")
        fetchClients()
      } else {
        toast.error(`[ERR] ${data.message}`)
      }
    } catch {
      toast.error("[ERR] Failed to delete")
    }
  }

  return (
    <div className="min-h-screen p-6">
      <div className="absolute inset-0 scanline pointer-events-none opacity-20" />
      
      <header className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="outline" size="sm" className="border-[#ff3333]/50 text-[#ff3333] gap-2">
              <ArrowLeft size={16} /> BACK
            </Button>
          </Link>
          <div>
            <span className="text-xl font-bold glow tracking-wider">SKYFORGE</span>
            <div className="text-xs text-[#00ff41]/50">/ tools / nas-clients</div>
          </div>
        </div>
        <Button onClick={() => setShowForm(!showForm)} className="bg-[#00ff41] text-black hover:bg-[#00ff41]/80 gap-2">
          <Plus size={18} /> {showForm ? "CANCEL" : "ADD CLIENT"}
        </Button>
      </header>

      {showForm && (
        <Card className="bg-[#0f0f0f]/80 border-[#00ff41]/30 mb-6">
          <CardHeader><CardTitle className="text-[#00ff41] flex items-center gap-2"><Plus size={20} /> NEW CLIENT</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-[#00ff41]/70">NAME</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="mikrotik-main" className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-[#00ff41]/70">IP/NETWORK</Label>
                <Input value={form.ip} onChange={(e) => setForm({ ...form, ip: e.target.value })} placeholder="192.168.1.0/24" className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label className="text-xs text-[#00ff41]/70">SECRET</Label>
                <Input value={form.secret} onChange={(e) => setForm({ ...form, secret: e.target.value })} placeholder="radiussecret" className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono" />
              </div>
              <div className="space-y-2">
                <Label className="text-xs text-[#00ff41]/70">SHORTNAME (optional)</Label>
                <Input value={form.shortname} onChange={(e) => setForm({ ...form, shortname: e.target.value })} placeholder="mikrotik" className="bg-[#0a0a0a] border-[#00ff41]/30 text-[#00ff41] font-mono" />
              </div>
            </div>
            <Button onClick={handleAdd} disabled={saving} className="bg-[#00ff41] text-black">{saving ? "SAVING..." : "SAVE CLIENT"}</Button>
          </CardContent>
        </Card>
      )}

      <Card className="bg-[#0f0f0f]/80 border-[#ff3333]/30">
        <CardHeader><CardTitle className="text-[#ff3333] flex items-center gap-2"><Wifi size={20} /> NAS CLIENTS</CardTitle></CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center text-[#00ff41]/50 py-8">Loading...</div>
          ) : clients.length === 0 ? (
            <div className="text-center text-[#00ff41]/50 py-8">No clients found</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm font-mono">
                <thead>
                  <tr className="text-[#ff3333]/70 border-b border-[#ff3333]/20">
                    <th className="text-left py-2 px-3">NAME</th>
                    <th className="text-left py-2 px-3">IP/NETWORK</th>
                    <th className="text-left py-2 px-3">SECRET</th>
                    <th className="text-right py-2 px-3">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  {clients.map((client, i) => (
                    <tr key={i} className="border-b border-[#ff3333]/10 hover:bg-[#ff3333]/5">
                      <td className="py-2 px-3 text-[#00d4ff]">{client.name}</td>
                      <td className="py-2 px-3">{client.ip}</td>
                      <td className="py-2 px-3 text-[#888]">••••••••</td>
                      <td className="py-2 px-3 text-right">
                        <Button onClick={() => handleDelete(client.name)} size="sm" variant="outline" className="border-[#ff3333]/50 text-[#ff3333] gap-2">
                          <Trash2 size={14} /> DELETE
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
