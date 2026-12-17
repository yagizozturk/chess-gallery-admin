
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "public": {
          Tables: {
            "achievements": {
                  Row: {
                    "coin_reward": number,"created_at": string,"description": string | null,"id": string,"slug": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "coin_reward"?: number,"created_at"?: string,"description"?: string | null,"id"?: string,"slug": string,"title": string
                  }
                  Update: {
                    "coin_reward"?: number,"created_at"?: string,"description"?: string | null,"id"?: string,"slug"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                },"chapters": {
                  Row: {
                    "created_at": string,"id": string,"is_final": boolean,"order_index": number,"section_id": string,"type": Database["public"]['Enums']["puzzle_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_final"?: boolean,"order_index": number,"section_id": string,"type"?: Database["public"]['Enums']["puzzle_type"]
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_final"?: boolean,"order_index"?: number,"section_id"?: string,"type"?: Database["public"]['Enums']["puzzle_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "chapters_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"currency_ledger": {
                  Row: {
                    "amount": number,"attempt_id": string | null,"created_at": string,"guess_attempt_id": string | null,"id": number,"reason": Database["public"]['Enums']["currency_reason"],"section_id": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "amount": number,"attempt_id"?: string | null,"created_at"?: string,"guess_attempt_id"?: string | null,"id"?: never,"reason": Database["public"]['Enums']["currency_reason"],"section_id"?: string | null,"user_id": string
                  }
                  Update: {
                    "amount"?: number,"attempt_id"?: string | null,"created_at"?: string,"guess_attempt_id"?: string | null,"id"?: never,"reason"?: Database["public"]['Enums']["currency_reason"],"section_id"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "currency_ledger_attempt_id_fkey"
      columns: ["attempt_id"]
isOneToOne: false
      referencedRelation: "puzzle_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "currency_ledger_guess_attempt_id_fkey"
      columns: ["guess_attempt_id"]
isOneToOne: false
      referencedRelation: "guess_attempts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "currency_ledger_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "currency_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"guess_attempts": {
                  Row: {
                    "created_at": string,"id": string,"input_text": string,"is_correct": boolean,"normalized_text": string,"section_id": string,"tiles_open": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"input_text": string,"is_correct": boolean,"normalized_text": string,"section_id": string,"tiles_open": number,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"input_text"?: string,"is_correct"?: boolean,"normalized_text"?: string,"section_id"?: string,"tiles_open"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "guess_attempts_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "guess_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"map_figures": {
                  Row: {
                    "created_at": string,"kind": Database["public"]['Enums']["decoration_kind"],"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"kind": Database["public"]['Enums']["decoration_kind"],"storage_path": string
                  }
                  Update: {
                    "created_at"?: string,"kind"?: Database["public"]['Enums']["decoration_kind"],"storage_path"?: string
                  }
                  Relationships: [
                    
                  ]
                },"move_sequences": {
                  Row: {
                    "created_at": string,"id": string,"moves": string,"pgn": string | null,"setup_move": string | null,"start_fen": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"moves": string,"pgn"?: string | null,"setup_move"?: string | null,"start_fen": string
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"moves"?: string,"pgn"?: string | null,"setup_move"?: string | null,"start_fen"?: string
                  }
                  Relationships: [
                    
                  ]
                },"painting_answers": {
                  Row: {
                    "answer": string,"created_at": string,"id": string,"locale": string,"painting_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "answer": string,"created_at"?: string,"id"?: string,"locale": string,"painting_id": string
                  }
                  Update: {
                    "answer"?: string,"created_at"?: string,"id"?: string,"locale"?: string,"painting_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "painting_answers_painting_id_fkey"
      columns: ["painting_id"]
isOneToOne: false
      referencedRelation: "paintings"
      referencedColumns: ["id"]
    }
                  ]
                },"painting_descriptions": {
                  Row: {
                    "description": string,"locale": string,"painting_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "description": string,"locale": string,"painting_id": string
                  }
                  Update: {
                    "description"?: string,"locale"?: string,"painting_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "painting_descriptions_painting_id_fkey"
      columns: ["painting_id"]
isOneToOne: false
      referencedRelation: "paintings"
      referencedColumns: ["id"]
    }
                  ]
                },"painting_titles": {
                  Row: {
                    "artist_display": string,"locale": string,"painting_id": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "artist_display": string,"locale": string,"painting_id": string,"title": string
                  }
                  Update: {
                    "artist_display"?: string,"locale"?: string,"painting_id"?: string,"title"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "painting_titles_painting_id_fkey"
      columns: ["painting_id"]
isOneToOne: false
      referencedRelation: "paintings"
      referencedColumns: ["id"]
    }
                  ]
                },"paintings": {
                  Row: {
                    "artist": string,"created_at": string,"height": number,"id": string,"license": string,"museum": string | null,"source_url": string | null,"storage_path": string,"title": string,"width": number,"year": string | null
                  }
                  ComputedFields: never
                  Insert: {
                    "artist": string,"created_at"?: string,"height": number,"id"?: string,"license": string,"museum"?: string | null,"source_url"?: string | null,"storage_path": string,"title": string,"width": number,"year"?: string | null
                  }
                  Update: {
                    "artist"?: string,"created_at"?: string,"height"?: number,"id"?: string,"license"?: string,"museum"?: string | null,"source_url"?: string | null,"storage_path"?: string,"title"?: string,"width"?: number,"year"?: string | null
                  }
                  Relationships: [
                    
                  ]
                },"player_achievements": {
                  Row: {
                    "achievement_id": string,"earned_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "achievement_id": string,"earned_at"?: string,"user_id": string
                  }
                  Update: {
                    "achievement_id"?: string,"earned_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_achievements_achievement_id_fkey"
      columns: ["achievement_id"]
isOneToOne: false
      referencedRelation: "achievements"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_achievements_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_progress": {
                  Row: {
                    "chapter_id": string,"completed_at": string,"puzzle_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"completed_at"?: string,"puzzle_id": string,"user_id": string
                  }
                  Update: {
                    "chapter_id"?: string,"completed_at"?: string,"puzzle_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_progress_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_progress_puzzle_id_fkey"
      columns: ["puzzle_id"]
isOneToOne: false
      referencedRelation: "puzzles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_progress_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_ratings": {
                  Row: {
                    "rating": number,"rd": number,"updated_at": string,"user_id": string,"volatility": number
                  }
                  ComputedFields: never
                  Insert: {
                    "rating": number,"rd": number,"updated_at"?: string,"user_id": string,"volatility": number
                  }
                  Update: {
                    "rating"?: number,"rd"?: number,"updated_at"?: string,"user_id"?: string,"volatility"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_ratings_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_section_state": {
                  Row: {
                    "created_at": string,"guessed_at": string | null,"guessed_correctly": boolean,"guesses_left": number,"section_id": string,"tile_order": (number)[],"tiles_opened_at_last_wrong_guess": number,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"guessed_at"?: string | null,"guessed_correctly"?: boolean,"guesses_left"?: number,"section_id": string,"tile_order": (number)[],"tiles_opened_at_last_wrong_guess"?: number,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"guessed_at"?: string | null,"guessed_correctly"?: boolean,"guesses_left"?: number,"section_id"?: string,"tile_order"?: (number)[],"tiles_opened_at_last_wrong_guess"?: number,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_section_state_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "player_section_state_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"player_streaks": {
                  Row: {
                    "best_clean_streak": number,"current_clean_streak": number,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "best_clean_streak"?: number,"current_clean_streak"?: number,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "best_clean_streak"?: number,"current_clean_streak"?: number,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "player_streaks_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "created_at": string,"display_name": string | null,"id": string,"start_level": Database["public"]['Enums']["start_level"] | null
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"display_name"?: string | null,"id": string,"start_level"?: Database["public"]['Enums']["start_level"] | null
                  }
                  Update: {
                    "created_at"?: string,"display_name"?: string | null,"id"?: string,"start_level"?: Database["public"]['Enums']["start_level"] | null
                  }
                  Relationships: [
                    
                  ]
                },"puzzle_attempts": {
                  Row: {
                    "chapter_id": string,"client_duration_ms": number | null,"coins_earned": number,"correct_move_count": number,"created_at": string,"duration_ms": number | null,"finished_at": string | null,"hint_count": number,"id": string,"last_move_at": string | null,"max_correct_streak": number,"puzzle_id": string,"rating_after": number | null,"rating_before": number | null,"started_at": string | null,"status": Database["public"]['Enums']["attempt_status"],"user_id": string,"wrong_move_count": number
                  }
                  ComputedFields: never
                  Insert: {
                    "chapter_id": string,"client_duration_ms"?: number | null,"coins_earned"?: number,"correct_move_count"?: number,"created_at"?: string,"duration_ms"?: number | null,"finished_at"?: string | null,"hint_count"?: number,"id"?: string,"last_move_at"?: string | null,"max_correct_streak"?: number,"puzzle_id": string,"rating_after"?: number | null,"rating_before"?: number | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["attempt_status"],"user_id": string,"wrong_move_count"?: number
                  }
                  Update: {
                    "chapter_id"?: string,"client_duration_ms"?: number | null,"coins_earned"?: number,"correct_move_count"?: number,"created_at"?: string,"duration_ms"?: number | null,"finished_at"?: string | null,"hint_count"?: number,"id"?: string,"last_move_at"?: string | null,"max_correct_streak"?: number,"puzzle_id"?: string,"rating_after"?: number | null,"rating_before"?: number | null,"started_at"?: string | null,"status"?: Database["public"]['Enums']["attempt_status"],"user_id"?: string,"wrong_move_count"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "puzzle_attempts_chapter_id_fkey"
      columns: ["chapter_id"]
isOneToOne: false
      referencedRelation: "chapters"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "puzzle_attempts_puzzle_id_fkey"
      columns: ["puzzle_id"]
isOneToOne: false
      referencedRelation: "puzzles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "puzzle_attempts_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"puzzle_themes": {
                  Row: {
                    "puzzle_id": string,"theme_id": string,"weight": number
                  }
                  ComputedFields: never
                  Insert: {
                    "puzzle_id": string,"theme_id": string,"weight"?: number
                  }
                  Update: {
                    "puzzle_id"?: string,"theme_id"?: string,"weight"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "puzzle_themes_puzzle_id_fkey"
      columns: ["puzzle_id"]
isOneToOne: false
      referencedRelation: "puzzles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "puzzle_themes_theme_id_fkey"
      columns: ["theme_id"]
isOneToOne: false
      referencedRelation: "themes"
      referencedColumns: ["id"]
    }
                  ]
                },"puzzles": {
                  Row: {
                    "created_at": string,"id": string,"is_active": boolean,"move_sequence_id": string,"popularity": number | null,"rating": number,"rating_deviation": number | null,"source": string,"source_id": string | null,"type": Database["public"]['Enums']["puzzle_type"]
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"move_sequence_id": string,"popularity"?: number | null,"rating": number,"rating_deviation"?: number | null,"source"?: string,"source_id"?: string | null,"type"?: Database["public"]['Enums']["puzzle_type"]
                  }
                  Update: {
                    "created_at"?: string,"id"?: string,"is_active"?: boolean,"move_sequence_id"?: string,"popularity"?: number | null,"rating"?: number,"rating_deviation"?: number | null,"source"?: string,"source_id"?: string | null,"type"?: Database["public"]['Enums']["puzzle_type"]
                  }
                  Relationships: [
                    {
      foreignKeyName: "puzzles_move_sequence_id_fkey"
      columns: ["move_sequence_id"]
isOneToOne: true
      referencedRelation: "move_sequences"
      referencedColumns: ["id"]
    }
                  ]
                },"section_decorations": {
                  Row: {
                    "bend": number,"created_at": string,"kind": Database["public"]['Enums']["decoration_kind"],"section_id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "bend": number,"created_at"?: string,"kind": Database["public"]['Enums']["decoration_kind"],"section_id": string,"storage_path": string
                  }
                  Update: {
                    "bend"?: number,"created_at"?: string,"kind"?: Database["public"]['Enums']["decoration_kind"],"section_id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "section_decorations_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"section_gates": {
                  Row: {
                    "aspect": number,"created_at": string,"kind": Database["public"]['Enums']["decoration_kind"],"section_id": string,"storage_path": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aspect": number,"created_at"?: string,"kind": Database["public"]['Enums']["decoration_kind"],"section_id": string,"storage_path": string
                  }
                  Update: {
                    "aspect"?: number,"created_at"?: string,"kind"?: Database["public"]['Enums']["decoration_kind"],"section_id"?: string,"storage_path"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "section_gates_section_id_fkey"
      columns: ["section_id"]
isOneToOne: true
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"section_names": {
                  Row: {
                    "locale": string,"name": string,"section_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "locale": string,"name": string,"section_id": string
                  }
                  Update: {
                    "locale"?: string,"name"?: string,"section_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "section_names_section_id_fkey"
      columns: ["section_id"]
isOneToOne: false
      referencedRelation: "sections"
      referencedColumns: ["id"]
    }
                  ]
                },"sections": {
                  Row: {
                    "created_at": string,"final_bonus": number,"full_collection_bonus": number,"grid_cols": number,"grid_rows": number,"guess_bonus_per_tile": number,"guess_cooldown_tiles": number,"id": string,"is_active": boolean,"order_index": number,"painting_id": string,"tile_version": number
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"final_bonus"?: number,"full_collection_bonus"?: number,"grid_cols": number,"grid_rows": number,"guess_bonus_per_tile"?: number,"guess_cooldown_tiles"?: number,"id"?: string,"is_active"?: boolean,"order_index": number,"painting_id": string,"tile_version"?: number
                  }
                  Update: {
                    "created_at"?: string,"final_bonus"?: number,"full_collection_bonus"?: number,"grid_cols"?: number,"grid_rows"?: number,"guess_bonus_per_tile"?: number,"guess_cooldown_tiles"?: number,"id"?: string,"is_active"?: boolean,"order_index"?: number,"painting_id"?: string,"tile_version"?: number
                  }
                  Relationships: [
                    {
      foreignKeyName: "sections_painting_id_fkey"
      columns: ["painting_id"]
isOneToOne: false
      referencedRelation: "paintings"
      referencedColumns: ["id"]
    }
                  ]
                },"themes": {
                  Row: {
                    "category": string,"created_at": string,"id": string,"slug": string,"title": string
                  }
                  ComputedFields: never
                  Insert: {
                    "category"?: string,"created_at"?: string,"id"?: string,"slug": string,"title": string
                  }
                  Update: {
                    "category"?: string,"created_at"?: string,"id"?: string,"slug"?: string,"title"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "leaderboard_all_time": {
                  Row: {
                    "coins": number | null,"display_name": string | null,"rank": number | null,"user_id": string
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "currency_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"leaderboard_weekly": {
                  Row: {
                    "coins": number | null,"display_name": string | null,"rank": number | null,"user_id": string,"week_start": string | null
                  }
                  ComputedFields: never
                  Relationships: [
                    {
      foreignKeyName: "currency_ledger_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Functions: {
            "complete_onboarding":
{ Args: { "p_display_name"?: string,"p_start_level": Database["public"]['Enums']["start_level"] }; Returns: Json
                           },
"configure_storage_signing":
{ Args: { "p_service_role_key": string,"p_storage_internal_url"?: string,"p_storage_url": string }; Returns: undefined
                           },
"get_chapter_preview":
{ Args: { "p_chapter_id": string }; Returns: {
              "puzzle_rating": number,"theme_slug": string,"theme_title": string
            }[]
                           },
"get_journey":
{ Args: { "p_locale"?: string }; Returns: Json
                           },
"get_leaderboard":
{ Args: { "p_limit"?: number,"p_period": string }; Returns: Json
                           },
"guess_painting":
{ Args: { "p_locale"?: string,"p_section_id": string,"p_text": string }; Returns: Json
                           },
"next_puzzle_for_chapter":
{ Args: { "p_chapter_id": string }; Returns: {
              "already_completed": boolean,"attempt_id": string,"is_final": boolean,"moves": string,"puzzle_id": string,"puzzle_rating": number,"puzzle_type": Database["public"]['Enums']["puzzle_type"],"setup_move": string,"start_fen": string,"started_at": string
            }[]
                           },
"record_puzzle_move":
{ Args: { "p_attempt_id": string }; Returns: undefined
                           },
"save_puzzle_attempt":
{ Args: { "p_attempt_id": string,"p_client_duration_ms": number,"p_correct_move_count": number,"p_hint_count": number,"p_max_correct_streak": number,"p_status": Database["public"]['Enums']["attempt_status"],"p_wrong_move_count": number }; Returns: Json
                           },
"set_display_name":
{ Args: { "p_display_name": string }; Returns: Json
                           },
"start_puzzle_attempt":
{ Args: { "p_chapter_id": string }; Returns: {
              "already_completed": boolean,"attempt_id": string,"is_final": boolean,"moves": string,"puzzle_id": string,"puzzle_rating": number,"puzzle_type": Database["public"]['Enums']["puzzle_type"],"setup_move": string,"start_fen": string,"started_at": string,"theme_slug": string,"theme_title": string
            }[]
                           }
          }
          Enums: {
            "attempt_status": "started"|"completed"|"failed"|"abandoned"|"expired","currency_reason": "puzzle"|"final_bonus"|"achievement"|"guess_bonus"|"full_collection","decoration_kind": "lottie"|"image","puzzle_type": "tactic"|"opening"|"famous_game","start_level": "beginner"|"easy"|"medium"|"hard"|"expert"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "public": {
          Enums: {
            "attempt_status": ["started", "completed", "failed", "abandoned", "expired"],"currency_reason": ["puzzle", "final_bonus", "achievement", "guess_bonus", "full_collection"],"decoration_kind": ["lottie", "image"],"puzzle_type": ["tactic", "opening", "famous_game"],"start_level": ["beginner", "easy", "medium", "hard", "expert"]
          }
        }
} as const
