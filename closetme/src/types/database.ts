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
          id: string;
          occasion: string;
          style: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          occasion: string;
          style: string;
          user_id?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          occasion?: string;
          style?: string;
          user_id?: string;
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
        Args: { p_garment_ids: string[]; p_occasion: string; p_style: string };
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
