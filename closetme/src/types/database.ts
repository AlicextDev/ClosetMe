// Tipos do banco no formato gerado pelo Supabase CLI.
// Depois de criar o projeto, dá para regenerar com:
//   npx supabase gen types typescript --project-id <id> > src/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      custom_occasions: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          styles: string[];
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          styles: string[];
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          styles?: string[];
          user_id?: string;
        };
        Relationships: [];
      };
      garments: {
        Row: {
          category: string;
          color: string;
          created_at: string;
          id: string;
          name: string;
          photo_path: string | null;
          season: string;
          size: string | null;
          styles: string[];
          user_id: string;
        };
        Insert: {
          category: string;
          color: string;
          created_at?: string;
          id?: string;
          name: string;
          photo_path?: string | null;
          season: string;
          size?: string | null;
          styles: string[];
          user_id?: string;
        };
        Update: {
          category?: string;
          color?: string;
          created_at?: string;
          id?: string;
          name?: string;
          photo_path?: string | null;
          season?: string;
          size?: string | null;
          styles?: string[];
          user_id?: string;
        };
        Relationships: [];
      };
      outfit_garments: {
        Row: {
          garment_id: string;
          outfit_id: string;
          position: number;
        };
        Insert: {
          garment_id: string;
          outfit_id: string;
          position?: number;
        };
        Update: {
          garment_id?: string;
          outfit_id?: string;
          position?: number;
        };
        Relationships: [
          {
            foreignKeyName: "outfit_garments_garment_id_fkey";
            columns: ["garment_id"];
            isOneToOne: false;
            referencedRelation: "garments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "outfit_garments_outfit_id_fkey";
            columns: ["outfit_id"];
            isOneToOne: false;
            referencedRelation: "outfits";
            referencedColumns: ["id"];
          },
        ];
      };
      outfits: {
        Row: {
          created_at: string;
          custom_occasion_id: string | null;
          id: string;
          occasion: string;
          occasion_name: string | null;
          style: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          custom_occasion_id?: string | null;
          id?: string;
          occasion: string;
          occasion_name?: string | null;
          style: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          custom_occasion_id?: string | null;
          id?: string;
          occasion?: string;
          occasion_name?: string | null;
          style?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "outfits_custom_occasion_id_fkey";
            columns: ["custom_occasion_id"];
            isOneToOne: false;
            referencedRelation: "custom_occasions";
            referencedColumns: ["id"];
          },
        ];
      };
      user_preferences: {
        Row: {
          avoided_colors: string[];
          favorite_colors: string[];
          favorite_styles: string[];
          try_on_consent_at: string | null;
          updated_at: string;
          user_id: string;
          weekly_suggestions: boolean;
        };
        Insert: {
          avoided_colors?: string[];
          favorite_colors?: string[];
          favorite_styles?: string[];
          try_on_consent_at?: string | null;
          updated_at?: string;
          user_id?: string;
          weekly_suggestions?: boolean;
        };
        Update: {
          avoided_colors?: string[];
          favorite_colors?: string[];
          favorite_styles?: string[];
          try_on_consent_at?: string | null;
          updated_at?: string;
          user_id?: string;
          weekly_suggestions?: boolean;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      consume_ai_quota: {
        Args: { p_limit?: number };
        Returns: boolean;
      };
      consume_try_on_quota: {
        Args: { p_limit?: number };
        Returns: boolean;
      };
      delete_garment: {
        Args: { p_garment_id: string };
        Returns: string | null;
      };
      garment_deletion_impact: {
        Args: { p_garment_id: string };
        Returns: {
          affected_count: number;
          deleted_count: number;
          updated_count: number;
        }[];
      };
      save_outfit: {
        Args: {
          p_custom_occasion_id?: string;
          p_garment_ids: string[];
          p_occasion: string;
          p_style: string;
        };
        Returns: string;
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
