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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      activities: {
        Row: {
          company_id: string
          contact_id: string | null
          counts_as_touch: boolean
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          direction: Database["public"]["Enums"]["crm_direction"]
          external_id: string | null
          id: string
          kind: Database["public"]["Enums"]["crm_activity_kind"]
          next_step: string | null
          occurred_at: string
          summary: string
          updated_at: string
          via: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          contact_id?: string | null
          counts_as_touch?: boolean
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          direction?: Database["public"]["Enums"]["crm_direction"]
          external_id?: string | null
          id?: string
          kind: Database["public"]["Enums"]["crm_activity_kind"]
          next_step?: string | null
          occurred_at?: string
          summary: string
          updated_at?: string
          via?: string
        }
        Update: {
          company_id?: string
          contact_id?: string | null
          counts_as_touch?: boolean
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          direction?: Database["public"]["Enums"]["crm_direction"]
          external_id?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["crm_activity_kind"]
          next_step?: string | null
          occurred_at?: string
          summary?: string
          updated_at?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "activities_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "activities_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      agent_keys: {
        Row: {
          created_at: string
          created_by: string | null
          hint: string
          id: string
          key_hash: string
          last_used_at: string | null
          name: string
          profile_id: string
          revoked_at: string | null
          window_count: number
          window_start: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          hint: string
          id?: string
          key_hash: string
          last_used_at?: string | null
          name: string
          profile_id?: string
          revoked_at?: string | null
          window_count?: number
          window_start?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          hint?: string
          id?: string
          key_hash?: string
          last_used_at?: string | null
          name?: string
          profile_id?: string
          revoked_at?: string | null
          window_count?: number
          window_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "agent_keys_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "agent_keys_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_log: {
        Row: {
          action: string
          actor: string | null
          at: string
          changes: Json | null
          id: number
          row_id: string
          table_name: string
          via: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor?: string | null
          at?: string
          changes?: Json | null
          id?: never
          row_id: string
          table_name: string
          via: string
        }
        Update: {
          action?: string
          actor?: string | null
          at?: string
          changes?: Json | null
          id?: never
          row_id?: string
          table_name?: string
          via?: string
        }
        Relationships: []
      }
      companies: {
        Row: {
          address: string | null
          city: string | null
          company_type: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          domain: string | null
          id: string
          industry: string | null
          last_touch_channel:
            | Database["public"]["Enums"]["crm_activity_kind"]
            | null
          last_touch_date: string | null
          name: string
          next_step: string | null
          next_step_task_id: string | null
          notes: string | null
          owner_name: string | null
          size_notes: string | null
          slug: string
          source: string | null
          stage: Database["public"]["Enums"]["crm_stage"]
          stage_changed_at: string
          state: string | null
          tags: string[]
          updated_at: string
          via: string
          warmth: Database["public"]["Enums"]["crm_warmth"]
          website: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          city?: string | null
          company_type?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          domain?: never
          id?: string
          industry?: string | null
          last_touch_channel?:
            | Database["public"]["Enums"]["crm_activity_kind"]
            | null
          last_touch_date?: string | null
          name: string
          next_step?: string | null
          next_step_task_id?: string | null
          notes?: string | null
          owner_name?: string | null
          size_notes?: string | null
          slug: string
          source?: string | null
          stage?: Database["public"]["Enums"]["crm_stage"]
          stage_changed_at?: string
          state?: string | null
          tags?: string[]
          updated_at?: string
          via?: string
          warmth?: Database["public"]["Enums"]["crm_warmth"]
          website?: string | null
        }
        Update: {
          address?: string | null
          city?: string | null
          company_type?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          domain?: never
          id?: string
          industry?: string | null
          last_touch_channel?:
            | Database["public"]["Enums"]["crm_activity_kind"]
            | null
          last_touch_date?: string | null
          name?: string
          next_step?: string | null
          next_step_task_id?: string | null
          notes?: string | null
          owner_name?: string | null
          size_notes?: string | null
          slug?: string
          source?: string | null
          stage?: Database["public"]["Enums"]["crm_stage"]
          stage_changed_at?: string
          state?: string | null
          tags?: string[]
          updated_at?: string
          via?: string
          warmth?: Database["public"]["Enums"]["crm_warmth"]
          website?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "companies_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "companies_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "companies_next_step_task_fk"
            columns: ["next_step_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["id"]
          },
        ]
      }
      contacts: {
        Row: {
          company_id: string
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          email: string | null
          email_status: string | null
          full_name: string
          id: string
          is_decision_maker: boolean
          notes: string | null
          phone: string | null
          role: string | null
          updated_at: string
          via: string
        }
        ComputedFields: never
        Insert: {
          company_id: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_status?: string | null
          full_name: string
          id?: string
          is_decision_maker?: boolean
          notes?: string | null
          phone?: string | null
          role?: string | null
          updated_at?: string
          via?: string
        }
        Update: {
          company_id?: string
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          email?: string | null
          email_status?: string | null
          full_name?: string
          id?: string
          is_decision_maker?: boolean
          notes?: string | null
          phone?: string | null
          role?: string | null
          updated_at?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "contacts_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "contacts_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          display_name: string
          id: string
          is_active: boolean
          role: Database["public"]["Enums"]["crm_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name?: string
          id: string
          is_active?: boolean
          role?: Database["public"]["Enums"]["crm_role"]
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          is_active?: boolean
          role?: Database["public"]["Enums"]["crm_role"]
        }
        Relationships: []
      }
      tasks: {
        Row: {
          company_id: string | null
          completed_at: string | null
          completed_by: string | null
          contact_id: string | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          deleted_by: string | null
          due_on: string | null
          id: string
          title: string
          updated_at: string
          via: string
        }
        ComputedFields: never
        Insert: {
          company_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          due_on?: string | null
          id?: string
          title: string
          updated_at?: string
          via?: string
        }
        Update: {
          company_id?: string | null
          completed_at?: string | null
          completed_by?: string | null
          contact_id?: string | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          deleted_by?: string | null
          due_on?: string | null
          id?: string
          title?: string
          updated_at?: string
          via?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_completed_by_fkey"
            columns: ["completed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_contact_id_fkey"
            columns: ["contact_id"]
            isOneToOne: false
            referencedRelation: "contacts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_deleted_by_fkey"
            columns: ["deleted_by"]
            isOneToOne: false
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
      agent_api: {
        Args: {
          p_action: string
          p_args?: Json
          p_idempotency?: string
          p_key: string
        }
        Returns: Json
      }
      log_activity: {
        Args: {
          p_company: string
          p_contact?: string
          p_direction?: Database["public"]["Enums"]["crm_direction"]
          p_due?: string
          p_kind: Database["public"]["Enums"]["crm_activity_kind"]
          p_next_step?: string
          p_occurred_at?: string
          p_summary: string
        }
        Returns: string
      }
    }
    Enums: {
      crm_activity_kind:
        | "call"
        | "email"
        | "meeting"
        | "visit"
        | "text"
        | "linkedin"
        | "note"
      crm_direction: "outbound" | "inbound" | "internal"
      crm_role: "admin" | "member" | "viewer" | "agent"
      crm_stage:
        | "lead"
        | "contacted"
        | "replied"
        | "meeting"
        | "proposal"
        | "won"
        | "lost"
        | "partner"
      crm_warmth: "existing_client" | "past_client" | "family" | "warm" | "cold"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      crm_activity_kind: [
        "call",
        "email",
        "meeting",
        "visit",
        "text",
        "linkedin",
        "note",
      ],
      crm_direction: ["outbound", "inbound", "internal"],
      crm_role: ["admin", "member", "viewer", "agent"],
      crm_stage: [
        "lead",
        "contacted",
        "replied",
        "meeting",
        "proposal",
        "won",
        "lost",
        "partner",
      ],
      crm_warmth: ["existing_client", "past_client", "family", "warm", "cold"],
    },
  },
} as const
