export type Json = string | number | boolean | null | { [key: string]: Json } | Json[]

export type UserRole = string
export type ArticleStatus = 'published' | 'draft' | 'pending'
export type ArticleCategory = '정부지원' | 'R&D' | '데모데이' | '포폴사소식' | '업계뉴스'
export type NewsQueueStatus = 'pending' | 'approved' | 'rejected'
export type ChannelType = 'public' | 'announcement' | 'dm'

export interface GeneratedArticleCard {
  title: string
  summary: string
  deadline: string | null
  source_url: string | null
  suggested_category: ArticleCategory
}

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          email: string
          role: UserRole
          company_name: string | null
          name: string | null
          phone: string | null
          position: string | null
          email_notify: boolean
          item_name: string | null
          business_field: string | null
          item_description: string | null
          is_super_admin: boolean
          reviewer_id: string | null
          created_at: string
        }
        Insert: {
          id: string
          email: string
          role?: UserRole
          company_name?: string | null
          name?: string | null
          phone?: string | null
          position?: string | null
          email_notify?: boolean
          item_name?: string | null
          business_field?: string | null
          item_description?: string | null
          is_super_admin?: boolean
          reviewer_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          email?: string
          role?: UserRole
          company_name?: string | null
          name?: string | null
          phone?: string | null
          position?: string | null
          email_notify?: boolean
          item_name?: string | null
          business_field?: string | null
          item_description?: string | null
          is_super_admin?: boolean
          reviewer_id?: string | null
          created_at?: string
        }
        Relationships: []
      }
      signup_requests: {
        Row: {
          id: string
          name: string
          email: string
          requested_role: string
          reviewer_id: string | null
          company_name: string | null
          item_name: string | null
          business_field: string | null
          item_description: string | null
          message: string | null
          password: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          email: string
          requested_role?: string
          reviewer_id?: string | null
          company_name?: string | null
          item_name?: string | null
          business_field?: string | null
          item_description?: string | null
          message?: string | null
          password?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          email?: string
          requested_role?: string
          reviewer_id?: string | null
          company_name?: string | null
          item_name?: string | null
          business_field?: string | null
          item_description?: string | null
          message?: string | null
          password?: string | null
          status?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "signup_requests_reviewer_id_fkey"
            columns: ["reviewer_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      companies: {
        Row: {
          id: string
          name: string
          keywords: string[]
          description: string | null
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          keywords?: string[]
          description?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          keywords?: string[]
          description?: string | null
          created_at?: string
        }
        Relationships: []
      }
      articles: {
        Row: {
          id: string
          title: string
          summary: string | null
          source_url: string | null
          category: string | null
          deadline: string | null
          status: ArticleStatus
          created_at: string
        }
        Insert: {
          id?: string
          title: string
          summary?: string | null
          source_url?: string | null
          category?: string | null
          deadline?: string | null
          status?: ArticleStatus
          created_at?: string
        }
        Update: {
          id?: string
          title?: string
          summary?: string | null
          source_url?: string | null
          category?: string | null
          deadline?: string | null
          status?: ArticleStatus
          created_at?: string
        }
        Relationships: []
      }
      news_queue: {
        Row: {
          id: string
          company_id: string | null
          title: string
          summary: string | null
          source_url: string | null
          status: NewsQueueStatus
          created_at: string
        }
        Insert: {
          id?: string
          company_id?: string | null
          title: string
          summary?: string | null
          source_url?: string | null
          status?: NewsQueueStatus
          created_at?: string
        }
        Update: {
          id?: string
          company_id?: string | null
          title?: string
          summary?: string | null
          source_url?: string | null
          status?: NewsQueueStatus
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "news_queue_company_id_fkey"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          }
        ]
      }
      channels: {
        Row: {
          id: string
          name: string
          type: ChannelType
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          type: ChannelType
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          type?: ChannelType
          created_at?: string
        }
        Relationships: []
      }
      channel_members: {
        Row: {
          channel_id: string
          user_id: string
        }
        Insert: {
          channel_id: string
          user_id: string
        }
        Update: {
          channel_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "channel_members_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "channel_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      messages: {
        Row: {
          id: string
          channel_id: string
          user_id: string
          content: string
          created_at: string
        }
        Insert: {
          id?: string
          channel_id: string
          user_id: string
          content: string
          created_at?: string
        }
        Update: {
          id?: string
          channel_id?: string
          user_id?: string
          content?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      channel_reads: {
        Row: {
          user_id: string
          channel_id: string
          last_read_at: string
        }
        Insert: {
          user_id: string
          channel_id: string
          last_read_at?: string
        }
        Update: {
          last_read_at?: string
        }
        Relationships: []
      }
      roles: {
        Row: {
          name: string
        }
        Insert: {
          name: string
        }
        Update: {
          name?: string
        }
        Relationships: []
      }
      weekly_digests: {
        Row: {
          id: string
          week_label: string
          content: string
          status: string
          created_at: string
          published_at: string | null
        }
        Insert: {
          id?: string
          week_label: string
          content: string
          status?: string
          created_at?: string
          published_at?: string | null
        }
        Update: {
          week_label?: string
          content?: string
          status?: string
          published_at?: string | null
        }
        Relationships: []
      }
      cron_settings: {
        Row: {
          job_name: string
          label: string
          description: string | null
          enabled: boolean
          day_of_week: number
          last_run_at: string | null
          last_run_status: string | null
          last_run_message: string | null
        }
        Insert: {
          job_name: string
          label: string
          description?: string | null
          enabled?: boolean
          day_of_week?: number
          last_run_at?: string | null
          last_run_status?: string | null
          last_run_message?: string | null
        }
        Update: {
          job_name?: string
          label?: string
          description?: string | null
          enabled?: boolean
          day_of_week?: number
          last_run_at?: string | null
          last_run_status?: string | null
          last_run_message?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_vc: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
