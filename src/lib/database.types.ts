// Généré depuis le projet Supabase « kiparkan » (supabase gen types). Ne pas modifier à la main.
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      meetup_pings: {
        Row: { changed_at: string; meetup_id: string }
        Insert: { changed_at?: string; meetup_id: string }
        Update: { changed_at?: string; meetup_id?: string }
        Relationships: []
      }
      meetup_members: {
        Row: {
          computed_at: string | null
          created_at: string
          depart_at: string | null
          meetup_id: string
          origin: unknown
          origin_label: string | null
          responded_at: string | null
          response: Database["public"]["Enums"]["member_response"]
          role: Database["public"]["Enums"]["member_role"]
          route: Json | null
          transport: Database["public"]["Enums"]["transport_mode"] | null
          trip_minutes: number | null
          user_id: string
        }
        Insert: {
          computed_at?: string | null
          created_at?: string
          depart_at?: string | null
          meetup_id: string
          origin?: unknown
          origin_label?: string | null
          responded_at?: string | null
          response?: Database["public"]["Enums"]["member_response"]
          role?: Database["public"]["Enums"]["member_role"]
          route?: Json | null
          transport?: Database["public"]["Enums"]["transport_mode"] | null
          trip_minutes?: number | null
          user_id: string
        }
        Update: {
          computed_at?: string | null
          created_at?: string
          depart_at?: string | null
          meetup_id?: string
          origin?: unknown
          origin_label?: string | null
          responded_at?: string | null
          response?: Database["public"]["Enums"]["member_response"]
          role?: Database["public"]["Enums"]["member_role"]
          route?: Json | null
          transport?: Database["public"]["Enums"]["transport_mode"] | null
          trip_minutes?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetup_members_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meetup_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meetups: {
        Row: {
          address: string
          arrive_at: string
          created_at: string
          id: string
          invite_code: string
          latitude: number | null
          location: unknown
          longitude: number | null
          organizer_id: string
          place_name: string | null
          status: Database["public"]["Enums"]["meetup_status"]
          title: string | null
          updated_at: string
        }
        Insert: {
          address: string
          arrive_at: string
          created_at?: string
          id?: string
          invite_code?: string
          location: unknown
          organizer_id: string
          place_name?: string | null
          status?: Database["public"]["Enums"]["meetup_status"]
          title?: string | null
          updated_at?: string
        }
        Update: {
          address?: string
          arrive_at?: string
          created_at?: string
          id?: string
          invite_code?: string
          location?: unknown
          organizer_id?: string
          place_name?: string | null
          status?: Database["public"]["Enums"]["meetup_status"]
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meetups_organizer_id_fkey"
            columns: ["organizer_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          body: string | null
          dedupe_key: string | null
          id: string
          kind: string
          meetup_id: string | null
          pushed_at: string | null
          read_at: string | null
          sent_at: string
          title: string
          user_id: string
        }
        Insert: {
          body?: string | null
          id?: string
          kind: string
          meetup_id?: string | null
          read_at?: string | null
          sent_at?: string
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          id?: string
          kind?: string
          meetup_id?: string | null
          read_at?: string | null
          sent_at?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_meetup_id_fkey"
            columns: ["meetup_id"]
            isOneToOne: false
            referencedRelation: "meetups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      places: {
        Row: {
          address: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["place_kind"]
          label: string
          latitude: number | null
          location: unknown
          longitude: number | null
          user_id: string
        }
        Insert: {
          address: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["place_kind"]
          label: string
          location: unknown
          user_id: string
        }
        Update: {
          address?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["place_kind"]
          label?: string
          location?: unknown
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "places_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          first_name: string | null
          id: string
          margin_minutes: number
          preferred_transport: Database["public"]["Enums"]["transport_mode"]
          push_token: string | null
          reminder_minutes: number
          updated_at: string
        }
        Insert: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string | null
          id: string
          margin_minutes?: number
          preferred_transport?: Database["public"]["Enums"]["transport_mode"]
          push_token?: string | null
          reminder_minutes?: number
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          first_name?: string | null
          id?: string
          margin_minutes?: number
          preferred_transport?: Database["public"]["Enums"]["transport_mode"]
          push_token?: string | null
          reminder_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          expires_at: string | null
          is_active: boolean
          period: string | null
          product_id: string | null
          updated_at: string
          user_id: string
        }
        Insert: {
          expires_at?: string | null
          is_active?: boolean
          period?: string | null
          product_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          expires_at?: string | null
          is_active?: boolean
          period?: string | null
          product_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_my_account: { Args: never; Returns: undefined }
      departure_due: {
        Args: { p_limit?: number }
        Returns: { meetup_id: string; user_id: string }[]
      }
      departure_inputs: {
        Args: { p_meetup_id: string }
        Returns: {
          arrive_at: string
          dest_latitude: number
          dest_longitude: number
          margin_minutes: number
          organizer_id: string
          origin_latitude: number
          origin_longitude: number
          status: Database["public"]["Enums"]["meetup_status"]
          transport: Database["public"]["Enums"]["transport_mode"]
          unlocked: boolean
          user_id: string
        }[]
      }
      get_meetup_members: {
        Args: { p_meetup_id: string }
        Returns: {
          avatar_url: string
          depart_at: string
          first_name: string
          response: Database["public"]["Enums"]["member_response"]
          role: Database["public"]["Enums"]["member_role"]
          route: Json
          transport: Database["public"]["Enums"]["transport_mode"]
          trip_minutes: number
          unlocked: boolean
          user_id: string
        }[]
      }
      get_my_departure: {
        Args: { p_meetup_id: string }
        Returns: {
          origin_label: string
          origin_latitude: number
          origin_longitude: number
          transport: Database["public"]["Enums"]["transport_mode"]
        }[]
      }
      register_push_token: { Args: { p_token: string }; Returns: undefined }
      my_contacts: {
        Args: { p_exclude_meetup?: string }
        Returns: {
          avatar_url: string | null
          first_name: string
          last_at: string
          last_title: string
          user_id: string
        }[]
      }
      invite_contact: { Args: { p_meetup_id: string; p_user_id: string }; Returns: undefined }
      join_meetup: { Args: { p_code: string }; Returns: string }
      preview_meetup: {
        Args: { p_code: string }
        Returns: {
          address: string
          arrive_at: string
          going_count: number
          id: string
          organizer_first_name: string
          place_name: string
          status: Database["public"]["Enums"]["meetup_status"]
          title: string
        }[]
      }
    }
    Enums: {
      meetup_status: "scheduled" | "cancelled" | "past"
      member_response: "pending" | "going" | "not_going"
      member_role: "organizer" | "guest"
      place_kind: "home" | "work" | "other"
      transport_mode: "walk" | "bike" | "car" | "transit"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Update"]
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T]
