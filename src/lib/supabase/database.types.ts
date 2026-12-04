/**
 * Database types in the shape `supabase gen types typescript` produces.
 * Regenerate after schema changes with `npm run db:types` (requires a linked
 * project); keep this file in sync with supabase/migrations.
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Timestamps = { created_at: string };

export type NotificationType =
  | "guest_issue"
  | "guest_missing_info"
  | "guest_unanswered"
  | "guest_low_rating"
  | "cleaner_done"
  | "cleaner_issue"
  | "cleaner_restock"
  | "cleaner_note"
  | "calendar_new_stays"
  | "calendar_sync_failed"
  | "guest_arrival"
  | "extra_request";

export type Database = {
  __InternalSupabase: { PostgrestVersion: "13" };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          email_alerts: boolean;
          active_organization_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          email_alerts?: boolean;
          active_organization_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          email_alerts?: boolean;
          active_organization_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      organizations: {
        Row: { id: string; name: string; created_at: string; updated_at: string };
        Insert: { id?: string; name: string; created_at?: string; updated_at?: string };
        Update: { id?: string; name?: string; created_at?: string; updated_at?: string };
        Relationships: [];
      };
      organization_members: {
        Row: Timestamps & {
          organization_id: string;
          user_id: string;
          role: Database["public"]["Enums"]["member_role"];
        };
        Insert: {
          organization_id: string;
          user_id: string;
          role?: Database["public"]["Enums"]["member_role"];
          created_at?: string;
        };
        Update: {
          organization_id?: string;
          user_id?: string;
          role?: Database["public"]["Enums"]["member_role"];
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      properties: {
        Row: {
          id: string;
          organization_id: string;
          slug: string;
          name: string;
          area: string | null;
          address: string | null;
          tagline: string | null;
          welcome_message: string | null;
          max_guests: number | null;
          bedrooms: number | null;
          amenities: string[];
          check_in_time: string | null;
          check_out_time: string | null;
          wifi_network: string | null;
          wifi_password: string | null;
          host_name: string | null;
          host_phone: string | null;
          host_email: string | null;
          content_language: string;
          property_type: string | null;
          cleaner_token: string | null;
          cleaner_enabled: boolean;
          latitude: number | null;
          longitude: number | null;
          review_url_google: string | null;
          review_url_airbnb: string | null;
          review_url_booking: string | null;
          status: Database["public"]["Enums"]["property_status"];
          published_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          slug: string;
          name: string;
          area?: string | null;
          address?: string | null;
          tagline?: string | null;
          welcome_message?: string | null;
          max_guests?: number | null;
          bedrooms?: number | null;
          amenities?: string[];
          check_in_time?: string | null;
          check_out_time?: string | null;
          wifi_network?: string | null;
          wifi_password?: string | null;
          host_name?: string | null;
          host_phone?: string | null;
          host_email?: string | null;
          content_language?: string;
          property_type?: string | null;
          cleaner_token?: string | null;
          cleaner_enabled?: boolean;
          latitude?: number | null;
          longitude?: number | null;
          review_url_google?: string | null;
          review_url_airbnb?: string | null;
          review_url_booking?: string | null;
          status?: Database["public"]["Enums"]["property_status"];
          published_at?: string | null;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["properties"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "properties_organization_id_fkey";
            columns: ["organization_id"];
            isOneToOne: false;
            referencedRelation: "organizations";
            referencedColumns: ["id"];
          },
        ];
      };
      knowledge_items: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          category: Database["public"]["Enums"]["knowledge_category"];
          title: string;
          body: string;
          details: Json;
          status: Database["public"]["Enums"]["knowledge_status"];
          visibility: Database["public"]["Enums"]["knowledge_visibility"];
          source: Database["public"]["Enums"]["knowledge_source"];
          source_excerpt: string | null;
          is_featured: boolean;
          position: number;
          search: unknown;
          question_aliases: string[];
          stay_only: boolean;
          image_path: string | null;
          image_alt: string | null;
          image_width: number | null;
          image_height: number | null;
          created_by: string | null;
          updated_by: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          /** Set by trigger from the property; any value passed is overwritten. */
          organization_id?: string;
          category: Database["public"]["Enums"]["knowledge_category"];
          title: string;
          body?: string;
          details?: Json;
          status?: Database["public"]["Enums"]["knowledge_status"];
          visibility?: Database["public"]["Enums"]["knowledge_visibility"];
          source?: Database["public"]["Enums"]["knowledge_source"];
          source_excerpt?: string | null;
          is_featured?: boolean;
          position?: number;
          question_aliases?: string[];
          stay_only?: boolean;
          image_path?: string | null;
          image_alt?: string | null;
          image_width?: number | null;
          image_height?: number | null;
          created_by?: string | null;
          updated_by?: string | null;
          published_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["knowledge_items"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "knowledge_items_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ];
      };
      property_photos: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          storage_path: string;
          alt: string | null;
          width: number | null;
          height: number | null;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          storage_path: string;
          alt?: string | null;
          width?: number | null;
          height?: number | null;
          position?: number;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["property_photos"]["Insert"]>;
        Relationships: [
          {
            foreignKeyName: "property_photos_property_id_fkey";
            columns: ["property_id"];
            isOneToOne: false;
            referencedRelation: "properties";
            referencedColumns: ["id"];
          },
        ];
      };
      guest_questions: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          session_id: string;
          question: string;
          answer: string | null;
          outcome: Database["public"]["Enums"]["question_outcome"];
          source_item_ids: string[];
          locale: string | null;
          client_hash: string | null;
          model: string | null;
          latency_ms: number | null;
          resolved_item_id: string | null;
          helpful: boolean | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          session_id: string;
          question: string;
          answer?: string | null;
          outcome: Database["public"]["Enums"]["question_outcome"];
          source_item_ids?: string[];
          locale?: string | null;
          client_hash?: string | null;
          model?: string | null;
          latency_ms?: number | null;
          resolved_item_id?: string | null;
          helpful?: boolean | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["guest_questions"]["Insert"]>;
        Relationships: [];
      };
      guest_feedback: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          session_id: string | null;
          kind: Database["public"]["Enums"]["feedback_kind"];
          rating: number | null;
          message: string | null;
          context: string | null;
          question_id: string | null;
          client_hash: string | null;
          photo_path: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          session_id?: string | null;
          kind: Database["public"]["Enums"]["feedback_kind"];
          rating?: number | null;
          message?: string | null;
          context?: string | null;
          question_id?: string | null;
          client_hash?: string | null;
          photo_path?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["guest_feedback"]["Insert"]>;
        Relationships: [];
      };
      guest_events: {
        Row: {
          id: number;
          property_id: string;
          organization_id: string;
          session_id: string;
          type: string;
          target: string | null;
          created_at: string;
        };
        Insert: {
          property_id: string;
          organization_id?: string;
          session_id: string;
          type: string;
          target?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["guest_events"]["Insert"]>;
        Relationships: [];
      };
      calendar_feeds: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          label: string;
          url: string;
          last_synced_at: string | null;
          last_error: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          label: string;
          url: string;
          last_synced_at?: string | null;
          last_error?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["calendar_feeds"]["Insert"]>;
        Relationships: [];
      };
      stays: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          token: string;
          guest_name: string | null;
          check_in: string;
          check_out: string;
          source: "manual" | "ical";
          feed_id: string | null;
          external_uid: string | null;
          summary: string | null;
          notes: string | null;
          ignored_at: string | null;
          arrival_eta: string | null;
          guest_count: number | null;
          arrival_submitted_at: string | null;
          messages_sent: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          token?: string;
          guest_name?: string | null;
          check_in: string;
          check_out: string;
          source?: "manual" | "ical";
          feed_id?: string | null;
          external_uid?: string | null;
          summary?: string | null;
          notes?: string | null;
          ignored_at?: string | null;
          arrival_eta?: string | null;
          guest_count?: number | null;
          arrival_submitted_at?: string | null;
          messages_sent?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["stays"]["Insert"]>;
        Relationships: [];
      };
      operation_reports: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          kind: "done" | "issue" | "restock" | "note";
          message: string | null;
          photo_path: string | null;
          reporter_name: string | null;
          client_hash: string | null;
          resolved_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          kind: "done" | "issue" | "restock" | "note";
          message?: string | null;
          photo_path?: string | null;
          reporter_name?: string | null;
          client_hash?: string | null;
          resolved_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["operation_reports"]["Insert"]>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          organization_id: string;
          property_id: string | null;
          type: NotificationType;
          title: string;
          body: string | null;
          link: string | null;
          urgent: boolean;
          read_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          organization_id: string;
          property_id?: string | null;
          type: NotificationType;
          title: string;
          body?: string | null;
          link?: string | null;
          urgent?: boolean;
          read_at?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["notifications"]["Insert"]>;
        Relationships: [];
      };
      extras: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          title: string;
          description: string;
          price_text: string | null;
          active: boolean;
          position: number;
          translations: Json;
          source_hash: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          property_id: string;
          /** Set by trigger from the property. */
          organization_id?: string;
          title: string;
          description?: string;
          price_text?: string | null;
          active?: boolean;
          position?: number;
          translations?: Json;
          source_hash?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["extras"]["Insert"]>;
        Relationships: [];
      };
      extra_requests: {
        Row: {
          id: string;
          property_id: string;
          organization_id: string;
          extra_id: string | null;
          extra_title: string;
          stay_id: string | null;
          guest_name: string | null;
          contact: string | null;
          message: string | null;
          status: "pending" | "approved" | "declined";
          client_hash: string | null;
          created_at: string;
          decided_at: string | null;
        };
        Insert: {
          id?: string;
          property_id: string;
          organization_id?: string;
          extra_id?: string | null;
          extra_title: string;
          stay_id?: string | null;
          guest_name?: string | null;
          contact?: string | null;
          message?: string | null;
          status?: "pending" | "approved" | "declined";
          client_hash?: string | null;
          created_at?: string;
          decided_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["extra_requests"]["Insert"]>;
        Relationships: [];
      };
      organization_invites: {
        Row: {
          id: string;
          organization_id: string;
          email: string;
          role: Database["public"]["Enums"]["member_role"];
          token: string;
          invited_by: string | null;
          created_at: string;
          expires_at: string;
          accepted_at: string | null;
        };
        Insert: {
          id?: string;
          organization_id: string;
          email: string;
          role?: Database["public"]["Enums"]["member_role"];
          token?: string;
          invited_by?: string | null;
          created_at?: string;
          expires_at?: string;
          accepted_at?: string | null;
        };
        Update: Partial<Database["public"]["Tables"]["organization_invites"]["Insert"]>;
        Relationships: [];
      };
      push_subscriptions: {
        Row: {
          id: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          endpoint: string;
          p256dh: string;
          auth: string;
          user_agent?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["push_subscriptions"]["Insert"]>;
        Relationships: [];
      };
      host_feedback: {
        Row: {
          id: string;
          user_id: string | null;
          organization_id: string | null;
          email: string | null;
          message: string;
          page: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          organization_id?: string | null;
          email?: string | null;
          message: string;
          page?: string | null;
          created_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["host_feedback"]["Insert"]>;
        Relationships: [];
      };
      knowledge_translations: {
        Row: {
          item_id: string;
          locale: string;
          property_id: string;
          organization_id: string;
          title: string;
          body: string;
          source_hash: string;
          origin: Database["public"]["Enums"]["translation_origin"];
          updated_at: string;
        };
        Insert: {
          item_id: string;
          locale: string;
          /** Set by trigger from the knowledge item. */
          property_id?: string;
          organization_id?: string;
          title: string;
          body?: string;
          source_hash: string;
          origin?: Database["public"]["Enums"]["translation_origin"];
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["knowledge_translations"]["Insert"]>;
        Relationships: [];
      };
      property_translations: {
        Row: {
          property_id: string;
          locale: string;
          organization_id: string;
          tagline: string | null;
          welcome_message: string | null;
          source_hash: string;
          origin: Database["public"]["Enums"]["translation_origin"];
          updated_at: string;
        };
        Insert: {
          property_id: string;
          locale: string;
          organization_id?: string;
          tagline?: string | null;
          welcome_message?: string | null;
          source_hash: string;
          origin?: Database["public"]["Enums"]["translation_origin"];
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["property_translations"]["Insert"]>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      get_stay_guide: { Args: { p_token: string; p_locale?: string | null }; Returns: Json };
      get_cleaner_view: { Args: { p_token: string }; Returns: Json };
      get_guest_guide: { Args: { p_slug: string; p_preview?: boolean; p_locale?: string | null }; Returns: Json };
      is_org_member: { Args: { org: string }; Returns: boolean };
    };
    Enums: {
      member_role: "owner" | "admin" | "member";
      property_status: "draft" | "published" | "archived";
      knowledge_category:
        | "arrival"
        | "home"
        | "rules"
        | "departure"
        | "local"
        | "safety"
        | "about"
        | "operations";
      knowledge_status: "suggested" | "draft" | "published";
      knowledge_visibility: "guest" | "private";
      knowledge_source: "host" | "ai" | "import";
      feedback_kind: "stay_rating" | "missing_info" | "issue" | "comment";
      question_outcome: "answered" | "unknown" | "refused" | "error";
      translation_origin: "machine" | "host";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database["public"];

export type Tables<T extends keyof PublicSchema["Tables"]> = PublicSchema["Tables"][T]["Row"];
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"];
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"];
export type Enums<T extends keyof PublicSchema["Enums"]> = PublicSchema["Enums"][T];
