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
      inventory: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          brand: string | null;
          weight: number;
          price: number | null;
          currency: string | null;
          url: string | null;
          image_url: string | null;
          quantity: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category?: string;
          brand?: string | null;
          weight?: number;
          price?: number | null;
          currency?: string | null;
          url?: string | null;
          image_url?: string | null;
          quantity?: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          category?: string;
          brand?: string | null;
          weight?: number;
          price?: number | null;
          currency?: string | null;
          url?: string | null;
          image_url?: string | null;
          quantity?: number;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      bags: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          icon: string | null;
          invite_token: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name?: string;
          icon?: string | null;
          invite_token?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          icon?: string | null;
          invite_token?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      bag_collaborators: {
        Row: {
          id: string;
          bag_id: string;
          user_id: string;
          email: string | null;
          role: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          bag_id: string;
          user_id: string;
          email?: string | null;
          role?: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          bag_id?: string;
          user_id?: string;
          email?: string | null;
          role?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bag_collaborators_bag_id_fkey";
            columns: ["bag_id"];
            isOneToOne: false;
            referencedRelation: "bags";
            referencedColumns: ["id"];
          },
        ];
      };
      bag_items: {
        Row: {
          id: string;
          bag_id: string;
          inventory_id: string;
          is_consumable: boolean;
          is_worn: boolean;
          quantity: number;
          assigned_to: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          bag_id: string;
          inventory_id: string;
          is_consumable?: boolean;
          is_worn?: boolean;
          quantity?: number;
          assigned_to?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          bag_id?: string;
          inventory_id?: string;
          is_consumable?: boolean;
          is_worn?: boolean;
          quantity?: number;
          assigned_to?: string | null;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "bag_items_bag_id_fkey";
            columns: ["bag_id"];
            isOneToOne: false;
            referencedRelation: "bags";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "bag_items_inventory_id_fkey";
            columns: ["inventory_id"];
            isOneToOne: false;
            referencedRelation: "inventory";
            referencedColumns: ["id"];
          },
        ];
      };
      tasks: {
        Row: {
          id: string;
          user_id: string;
          text: string;
          category: string;
          completed: boolean;
          order_index: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          text?: string;
          category?: string;
          completed?: boolean;
          order_index?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          text?: string;
          category?: string;
          completed?: boolean;
          order_index?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      bivouac_spots: {
        Row: {
          id: string;
          user_id: string;
          lat: number;
          lng: number;
          title: string;
          date: string;
          rating: number;
          description: string | null;
          image_url: string | null;
          companions: string | null;
          weather: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          lat: number;
          lng: number;
          title: string;
          date: string;
          rating?: number;
          description?: string | null;
          image_url?: string | null;
          companions?: string | null;
          weather?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          lat?: number;
          lng?: number;
          title?: string;
          date?: string;
          rating?: number;
          description?: string | null;
          image_url?: string | null;
          companions?: string | null;
          weather?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      radar_items: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          category: string;
          brand: string | null;
          weight: number;
          price: number | null;
          currency: string | null;
          url: string | null;
          image_url: string | null;
          quantity: number;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          category?: string;
          brand?: string | null;
          weight?: number;
          price?: number | null;
          currency?: string | null;
          url?: string | null;
          image_url?: string | null;
          quantity?: number;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          category?: string;
          brand?: string | null;
          weight?: number;
          price?: number | null;
          currency?: string | null;
          url?: string | null;
          image_url?: string | null;
          quantity?: number;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      public_shared_packs: {
        Row: {
          id: string;
          user_id: string | null;
          name: string;
          data: Json;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          name: string;
          data?: Json;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          name?: string;
          data?: Json;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      can_access_bag: {
        Args: { target_bag_id: string };
        Returns: boolean;
      };
      delete_user: {
        Args: Record<string, never>;
        Returns: undefined;
      };
      join_bag_by_token: {
        Args: { token_or_id: string; user_email?: string };
        Returns: string;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
