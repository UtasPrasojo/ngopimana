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
      cafe_submissions: {
        Row: {
          cafe_id: string | null
          created_at: string
          data: NonNullable<Json>
          feedback: string
          front_hash: string | null
          front_path: string | null
          id: string
          interior_hash: string | null
          interior_path: string | null
          request_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cafe_id?: string | null
          created_at?: string
          data: NonNullable<Json>
          feedback?: string
          front_hash?: string | null
          front_path?: string | null
          id?: string
          interior_hash?: string | null
          interior_path?: string | null
          request_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          cafe_id?: string | null
          created_at?: string
          data?: NonNullable<Json>
          feedback?: string
          front_hash?: string | null
          front_path?: string | null
          id?: string
          interior_hash?: string | null
          interior_path?: string | null
          request_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: 'cafe_submissions_cafe_id_fkey'
            columns: ['cafe_id']
            isOneToOne: false
            referencedRelation: 'coffee_shops'
            referencedColumns: ['id']
          },
        ]
      }
      coffee_shops: {
        Row: {
          address: string | null
          created_at: string
          description: string | null
          district: string | null
          elo_rating: number
          google_maps_url: string | null
          google_place_key: string | null
          id: string
          image_path: string | null
          instagram_url: string | null
          is_active: boolean
          latitude: number | null
          longitude: number | null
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
          google_place_key?: string | null
          id?: string
          image_path?: string | null
          instagram_url?: string | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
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
          google_place_key?: string | null
          id?: string
          image_path?: string | null
          instagram_url?: string | null
          is_active?: boolean
          latitude?: number | null
          longitude?: number | null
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
      submission_attempts: {
        Row: {
          created_at: string
          request_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          request_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          request_id?: string
          user_id?: string
        }
        Relationships: []
      }
      submission_regions: {
        Row: {
          district: string
          regency: string
        }
        ComputedFields: never
        Insert: {
          district: string
          regency: string
        }
        Update: {
          district?: string
          regency?: string
        }
        Relationships: []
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
      can_read_submission_photo: { Args: { p_path: string }; Returns: boolean }
      finalize_submission: {
        Args: { p_front_hash: string; p_interior_hash: string; p_request: string; p_user: string }
        Returns: string
      }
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
      list_submissions: {
        Args: { p_admin?: boolean; p_page?: number; p_status?: string }
        Returns: Json
      }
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
      reserve_submission: {
        Args: { p_data: Json; p_request: string; p_revision?: string; p_user: string }
        Returns: {
          cafe_id: string | null
          created_at: string
          data: NonNullable<Json>
          feedback: string
          front_hash: string | null
          front_path: string | null
          id: string
          interior_hash: string | null
          interior_path: string | null
          request_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
          user_id: string
        }
        SetofOptions: {
          from: '*'
          to: 'cafe_submissions'
          isOneToOne: true
          isSetofReturn: false
        }
      }
      review_submission: {
        Args: { p_action: string; p_feedback?: string; p_id: string; p_slug?: string }
        Returns: string
      }
      skip_match: { Args: { p_match_id: string }; Returns: undefined }
      submission_duplicates: {
        Args: {
          p_district: string
          p_latitude: number
          p_longitude: number
          p_maps_key?: string
          p_name: string
        }
        Returns: Json
      }
      submit_vote: { Args: { p_match_id: string; p_winner_id: string }; Returns: Json }
      validate_submission: { Args: { p: Json }; Returns: undefined }
      verified_submitter: { Args: { p_user: string }; Returns: boolean }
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
