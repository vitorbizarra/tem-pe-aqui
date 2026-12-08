export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      plant_photos: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          plant_id: string;
          storage_path: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string;
          id?: string;
          plant_id: string;
          storage_path: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          plant_id?: string;
          storage_path?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plant_photos_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plant_photos_plant_id_fkey";
            columns: ["plant_id"];
            isOneToOne: false;
            referencedRelation: "plants";
            referencedColumns: ["id"];
          },
        ];
      };
      plant_reports: {
        Row: {
          created_at: string;
          id: string;
          kind: string;
          plant_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          kind: string;
          plant_id: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          kind?: string;
          plant_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plant_reports_plant_id_fkey";
            columns: ["plant_id"];
            isOneToOne: false;
            referencedRelation: "plants";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plant_reports_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      plants: {
        Row: {
          created_at: string;
          created_by: string;
          id: string;
          is_private_property: boolean;
          last_confirmed_at: string;
          location: unknown;
          notes: string | null;
          precision: string;
          public_location: unknown;
          species_id: string;
          species_reviewed_at: string | null;
          status: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by: string;
          id?: string;
          is_private_property?: boolean;
          last_confirmed_at?: string;
          location: unknown;
          notes?: string | null;
          precision?: string;
          public_location: unknown;
          species_id: string;
          species_reviewed_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          created_by?: string;
          id?: string;
          is_private_property?: boolean;
          last_confirmed_at?: string;
          location?: unknown;
          notes?: string | null;
          precision?: string;
          public_location?: unknown;
          species_id?: string;
          species_reviewed_at?: string | null;
          status?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "plants_created_by_fkey";
            columns: ["created_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "plants_species_id_fkey";
            columns: ["species_id"];
            isOneToOne: false;
            referencedRelation: "species";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string | null;
          id: string;
          role: string;
        };
        ComputedFields: never;
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id: string;
          role?: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string | null;
          id?: string;
          role?: string;
        };
        Relationships: [];
      };
      species: {
        Row: {
          created_at: string;
          description: string | null;
          id: string;
          main_common_name: string;
          reviewed_at: string | null;
          reviewed_by: string | null;
          scientific_name: string | null;
          status: string;
          suggested_by: string | null;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          description?: string | null;
          id?: string;
          main_common_name: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          scientific_name?: string | null;
          status?: string;
          suggested_by?: string | null;
        };
        Update: {
          created_at?: string;
          description?: string | null;
          id?: string;
          main_common_name?: string;
          reviewed_at?: string | null;
          reviewed_by?: string | null;
          scientific_name?: string | null;
          status?: string;
          suggested_by?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "species_reviewed_by_fkey";
            columns: ["reviewed_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "species_suggested_by_fkey";
            columns: ["suggested_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      species_names: {
        Row: {
          id: string;
          kind: string;
          name: string;
          normalized_name: string;
          species_id: string;
        };
        ComputedFields: never;
        Insert: {
          id?: string;
          kind: string;
          name: string;
          normalized_name: string;
          species_id: string;
        };
        Update: {
          id?: string;
          kind?: string;
          name?: string;
          normalized_name?: string;
          species_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "species_names_species_id_fkey";
            columns: ["species_id"];
            isOneToOne: false;
            referencedRelation: "species";
            referencedColumns: ["id"];
          },
        ];
      };
      species_tags: {
        Row: {
          species_id: string;
          tag_slug: string;
        };
        ComputedFields: never;
        Insert: {
          species_id: string;
          tag_slug: string;
        };
        Update: {
          species_id?: string;
          tag_slug?: string;
        };
        Relationships: [
          {
            foreignKeyName: "species_tags_species_id_fkey";
            columns: ["species_id"];
            isOneToOne: false;
            referencedRelation: "species";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "species_tags_tag_slug_fkey";
            columns: ["tag_slug"];
            isOneToOne: false;
            referencedRelation: "tags";
            referencedColumns: ["slug"];
          },
        ];
      };
      tags: {
        Row: {
          label: string;
          slug: string;
        };
        ComputedFields: never;
        Insert: {
          label: string;
          slug: string;
        };
        Update: {
          label?: string;
          slug?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      admin_pending_species: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          description: string;
          id: string;
          main_common_name: string;
          other_names: string[];
          scientific_name: string;
          suggested_by_name: string;
          tag_slugs: string[];
        }[];
      };
      admin_review_queue: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          id: string;
          last_reported_at: string;
          photo_paths: string[];
          scientific_name: string;
          species_id: string;
          species_name: string;
          wrong_species_count: number;
        }[];
      };
      create_plant: {
        Args: {
          is_private_property: boolean;
          lat: number;
          lng: number;
          notes: string;
          photo_paths: string[];
          precision: string;
          species_id: string;
        };
        Returns: string;
      };
      get_plant: {
        Args: { plant_id: string };
        Returns: {
          created_at: string;
          id: string;
          is_owner: boolean;
          is_private_property: boolean;
          last_confirmed_at: string;
          lat: number;
          lng: number;
          not_found_count: number;
          notes: string;
          photo_paths: string[];
          precision: string;
          scientific_name: string;
          species_id: string;
          species_name: string;
          status: string;
          wrong_species_count: number;
        }[];
      };
      my_plants: {
        Args: Record<PropertyKey, never>;
        Returns: {
          created_at: string;
          id: string;
          is_private_property: boolean;
          last_confirmed_at: string;
          lat: number;
          lng: number;
          notes: string;
          photo_paths: string[];
          precision: string;
          public_lat: number;
          public_lng: number;
          species_id: string;
          species_name: string;
          status: string;
        }[];
      };
      nearby_plants: {
        Args: {
          filter_species_id: string;
          filter_tag?: string;
          max_results?: number;
          origin_lat: number;
          origin_lng: number;
          radius_m?: number;
        };
        Returns: {
          distance_m: number;
          id: string;
          is_private_property: boolean;
          last_confirmed_at: string;
          lat: number;
          lng: number;
          photo_path: string;
          precision: string;
          species_id: string;
          species_name: string;
          status: string;
        }[];
      };
      plants_in_bbox: {
        Args: {
          filter_species_id?: string;
          filter_tag?: string;
          max_lat: number;
          max_lng: number;
          min_lat: number;
          min_lng: number;
        };
        Returns: {
          id: string;
          is_private_property: boolean;
          last_confirmed_at: string;
          lat: number;
          lng: number;
          precision: string;
          species_id: string;
          species_name: string;
          status: string;
        }[];
      };
      resolve_plant_review: {
        Args: { action: string; new_species_id?: string; plant_id: string };
        Returns: undefined;
      };
      review_species: { Args: { action: string; species_id: string }; Returns: undefined };
      search_species: {
        Args: { query: string };
        Returns: {
          id: string;
          main_common_name: string;
          matched_name: string;
          scientific_name: string;
          score: number;
          tags: string[];
        }[];
      };
      suggest_species: {
        Args: {
          description?: string;
          main_common_name: string;
          other_names?: string[];
          scientific_name?: string;
          tag_slugs?: string[];
        };
        Returns: string;
      };
      update_species_suggestion: {
        Args: {
          description?: string;
          main_common_name: string;
          other_names?: string[];
          scientific_name?: string;
          species_id: string;
          tag_slugs?: string[];
        };
        Returns: undefined;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    keyof (DefaultSchema["Tables"] & DefaultSchema["Views"]) | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
