export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  public: {
    Tables: {
      action_events: {
        Row: {
          action: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_users: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      coffee_shops: {
        Row: {
          address: string | null
          created_at: string
          description: string | null
          district: string | null
          elo_rating: number
          google_maps_url: string | null
          id: string
          image_path: string | null
          instagram_url: string | null
          is_active: boolean
          losses: number
          name: string
          opening_hours: string | null
          slug: string
          total_matches: number
          updated_at: string
          wins: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          description?: string | null
          district?: string | null
          elo_rating?: number
          google_maps_url?: string | null
          id?: string
          image_path?: string | null
          instagram_url?: string | null
          is_active?: boolean
          losses?: number
          name: string
          opening_hours?: string | null
          slug: string
          total_matches?: number
          updated_at?: string
          wins?: number
        }
        Update: {
          address?: string | null
          created_at?: string
          description?: string | null
          district?: string | null
          elo_rating?: number
          google_maps_url?: string | null
          id?: string
          image_path?: string | null
          instagram_url?: string | null
          is_active?: boolean
          losses?: number
          name?: string
          opening_hours?: string | null
          slug?: string
          total_matches?: number
          updated_at?: string
          wins?: number
        }
        Relationships: []
      }
      matches: {
        Row: {
          cafe_a_id: string
          cafe_b_id: string
          completed_at: string | null
          created_at: string
          expires_at: string
          id: string
          status: Database['public']['Enums']['match_status']
          user_id: string
          match_payload: Json | null
        }
        ComputedFields: 'match_payload'
        Insert: {
          cafe_a_id: string
          cafe_b_id: string
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          status?: Database['public']['Enums']['match_status']
          user_id: string
        }
        Update: {
          cafe_a_id?: string
          cafe_b_id?: string
          completed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          status?: Database['public']['Enums']['match_status']
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'matches_cafe_a_id_fkey'
            columns: ['cafe_a_id']
            isOneToOne: false
            referencedRelation: 'coffee_shops'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'matches_cafe_b_id_fkey'
            columns: ['cafe_b_id']
            isOneToOne: false
            referencedRelation: 'coffee_shops'
            referencedColumns: ['id']
          },
        ]
      }
      matchmaking_config: {
        Row: {
          id: boolean
          rating_window: number
          recent_pairs: number
          similar_probability: number
          underexposed_probability: number
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          rating_window?: number
          recent_pairs?: number
          similar_probability?: number
          underexposed_probability?: number
        }
        Update: {
          id?: boolean
          rating_window?: number
          recent_pairs?: number
          similar_probability?: number
          underexposed_probability?: number
        }
        Relationships: []
      }
      rating_history: {
        Row: {
          coffee_shop_id: string
          created_at: string
          id: string
          rating_after: number
          rating_before: number
          vote_id: string
        }
        ComputedFields: never
        Insert: {
          coffee_shop_id: string
          created_at?: string
          id?: string
          rating_after: number
          rating_before: number
          vote_id: string
        }
        Update: {
          coffee_shop_id?: string
          created_at?: string
          id?: string
          rating_after?: number
          rating_before?: number
          vote_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'rating_history_coffee_shop_id_fkey'
            columns: ['coffee_shop_id']
            isOneToOne: false
            referencedRelation: 'coffee_shops'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'rating_history_vote_id_fkey'
            columns: ['vote_id']
            isOneToOne: false
            referencedRelation: 'votes'
            referencedColumns: ['id']
          },
        ]
      }
      votes: {
        Row: {
          created_at: string
          id: string
          loser_id: string
          match_id: string
          voter_id: string
          winner_id: string
          vote_result: Json | null
        }
        ComputedFields: 'vote_result'
        Insert: {
          created_at?: string
          id?: string
          loser_id: string
          match_id: string
          voter_id: string
          winner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          loser_id?: string
          match_id?: string
          voter_id?: string
          winner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'votes_loser_id_fkey'
            columns: ['loser_id']
            isOneToOne: false
            referencedRelation: 'coffee_shops'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'votes_match_id_fkey'
            columns: ['match_id']
            isOneToOne: true
            referencedRelation: 'matches'
            referencedColumns: ['id']
          },
          {
            foreignKeyName: 'votes_winner_id_fkey'
            columns: ['winner_id']
            isOneToOne: false
            referencedRelation: 'coffee_shops'
            referencedColumns: ['id']
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_analytics: { Args: Record<PropertyKey, never>; Returns: Json }
      admin_cafes: {
        Args: { p_active?: string; p_page?: number; p_search?: string }
        Returns: Json
      }
      admin_save_cafe: { Args: { p_data: Json; p_id?: string }; Returns: string }
      get_cafe_detail: { Args: { p_slug: string }; Returns: Json }
      get_cafes: {
        Args: { p_district?: string; p_page?: number; p_search?: string }
        Returns: Json
      }
      get_districts: { Args: Record<PropertyKey, never>; Returns: Json }
      get_leaderboard: {
        Args: { p_district?: string; p_page?: number; p_ranked?: boolean; p_search?: string }
        Returns: Json
      }
      get_next_match: { Args: Record<PropertyKey, never>; Returns: Json }
      get_rating_history: { Args: { p_cafe_id: string; p_page?: number }; Returns: Json }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      limit_action: { Args: { a: string; u: string }; Returns: undefined }
      lock_voter: { Args: Record<PropertyKey, never>; Returns: string }
      match_payload: {
        Args: {
          m: Omit<
            Database['public']['Tables']['matches']['Row'],
            Database['public']['Tables']['matches']['ComputedFields']
          >
        }
        Returns: Json
      }
      skip_match: { Args: { p_match_id: string }; Returns: undefined }
      submit_vote: { Args: { p_match_id: string; p_winner_id: string }; Returns: Json }
      vote_result: {
        Args: {
          v: Omit<
            Database['public']['Tables']['votes']['Row'],
            Database['public']['Tables']['votes']['ComputedFields']
          >
        }
        Returns: Json
      }
    }
    Enums: {
      match_status: 'pending' | 'completed' | 'skipped' | 'expired'
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      match_status: ['pending', 'completed', 'skipped', 'expired'],
    },
  },
} as const
