"use client"

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui/Card'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'

interface Room {
  id: string
  name: string
  created_at: string
}

interface RoomMessage {
  id: string
  room_id: string
  user_id: string
  content: string
  created_at: string
}

export default function RoomsPage() {
  const supabase = createClient()
  const [rooms, setRooms] = useState<Room[]>([])
  const [newRoomName, setNewRoomName] = useState('')
  const [activeRoom, setActiveRoom] = useState<Room | null>(null)
  const [messages, setMessages] = useState<RoomMessage[]>([])
  const [messageInput, setMessageInput] = useState('')

  useEffect(() => {
    supabase
      .from('rooms')
      .select('*')
      .order('created_at', { ascending: false })
      .then(({ data }) => setRooms(data ?? []))
  }, [])

  useEffect(() => {
    if (!activeRoom) return

    supabase
      .from('room_messages')
      .select('*')
      .eq('room_id', activeRoom.id)
      .order('created_at', { ascending: true })
      .then(({ data }) => setMessages(data ?? []))

    const channel = supabase
      .channel(`room:${activeRoom.id}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'studyos', table: 'room_messages', filter: `room_id=eq.${activeRoom.id}` },
        (payload) => setMessages((prev) => [...prev, payload.new as RoomMessage])
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [activeRoom])

  async function createRoom() {
    if (!newRoomName.trim()) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('rooms')
      .insert({ name: newRoomName, created_by: user.id })
      .select()
      .single()
    if (data) setRooms((prev) => [data, ...prev])
    setNewRoomName('')
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!messageInput.trim() || !activeRoom) return
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('room_messages').insert({
      room_id: activeRoom.id,
      user_id: user.id,
      content: messageInput,
    })
    setMessageInput('')
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-1">
        <h3 className="mb-3 font-semibold text-gray-900">Salas colaborativas</h3>
        <div className="mb-3 flex gap-2">
          <Input
            placeholder="Nova sala"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
          />
          <Button onClick={createRoom}>Criar</Button>
        </div>
        <div className="space-y-1">
          {rooms.map((room) => (
            <button
              key={room.id}
              onClick={() => setActiveRoom(room)}
              className={`block w-full rounded-lg px-3 py-2 text-left text-sm ${
                activeRoom?.id === room.id ? 'bg-brand text-white' : 'hover:bg-gray-100'
              }`}
            >
              {room.name}
            </button>
          ))}
        </div>
      </Card>

      <Card className="flex h-[60vh] flex-col lg:col-span-2">
        {!activeRoom ? (
          <p className="text-sm text-gray-500">Selecione ou crie uma sala para começar.</p>
        ) : (
          <>
            <h3 className="mb-3 font-semibold text-gray-900">{activeRoom.name}</h3>
            <div className="flex-1 space-y-2 overflow-y-auto">
              {messages.map((m) => (
                <div key={m.id} className="rounded-lg bg-gray-100 px-3 py-2 text-sm">
                  {m.content}
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} className="mt-4 flex gap-2">
              <Input
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Mensagem..."
              />
              <Button type="submit">Enviar</Button>
            </form>
          </>
        )}
      </Card>
    </div>
  )
}
