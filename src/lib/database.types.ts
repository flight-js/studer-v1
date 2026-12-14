// Generert fra Supabase-skjemaet (supabase gen types). Ikke rediger for hånd –
// generer på nytt etter endringer i supabase/migrations.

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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      ai_bruk: {
        Row: {
          antall: number
          bruker_id: string
          dato: string
          minutt_antall: number
          minutt_start: string
          vurderinger: number
        }
        Insert: {
          antall?: number
          bruker_id: string
          dato?: string
          minutt_antall?: number
          minutt_start?: string
          vurderinger?: number
        }
        Update: {
          antall?: number
          bruker_id?: string
          dato?: string
          minutt_antall?: number
          minutt_start?: string
          vurderinger?: number
        }
        Relationships: []
      }
      ai_bruk_totalt: {
        Row: {
          antall: number
          dato: string
          vurderinger: number
        }
        Insert: {
          antall?: number
          dato: string
          vurderinger?: number
        }
        Update: {
          antall?: number
          dato?: string
          vurderinger?: number
        }
        Relationships: []
      }
      betaling: {
        Row: {
          bruker_id: string
          gjelder_til: string | null
          oppdatert: string
          plan: string | null
          status: string | null
          stripe_abonnement: string | null
          stripe_kunde: string
        }
        Insert: {
          bruker_id: string
          gjelder_til?: string | null
          oppdatert?: string
          plan?: string | null
          status?: string | null
          stripe_abonnement?: string | null
          stripe_kunde: string
        }
        Update: {
          bruker_id?: string
          gjelder_til?: string | null
          oppdatert?: string
          plan?: string | null
          status?: string | null
          stripe_abonnement?: string | null
          stripe_kunde?: string
        }
        Relationships: []
      }
      fag: {
        Row: {
          id: string
          kompetansemaal: Json
          lareplan_kode: string | null
          lareplan_url: string | null
          navn: string
          sortering: number
          trinn_id: string
        }
        Insert: {
          id: string
          kompetansemaal?: Json
          lareplan_kode?: string | null
          lareplan_url?: string | null
          navn: string
          sortering: number
          trinn_id: string
        }
        Update: {
          id?: string
          kompetansemaal?: Json
          lareplan_kode?: string | null
          lareplan_url?: string | null
          navn?: string
          sortering?: number
          trinn_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fag_trinn_id_fkey"
            columns: ["trinn_id"]
            isOneToOne: false
            referencedRelation: "trinn"
            referencedColumns: ["id"]
          },
        ]
      }
      flashcards: {
        Row: {
          begrep: string
          forklaring: string
          id: number
          kjerne: boolean
          kilde: string | null
          minne: string
          sortering: number
          tema_id: string
        }
        Insert: {
          begrep: string
          forklaring: string
          id?: never
          kjerne?: boolean
          kilde?: string | null
          minne?: never
          sortering: number
          tema_id: string
        }
        Update: {
          begrep?: string
          forklaring?: string
          id?: never
          kjerne?: boolean
          kilde?: string | null
          minne?: never
          sortering?: number
          tema_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "flashcards_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      forslag: {
        Row: {
          bruker_id: string
          id: number
          opprettet: string
          tekst: string
          type: string
        }
        Insert: {
          bruker_id?: string
          id?: never
          opprettet?: string
          tekst: string
          type: string
        }
        Update: {
          bruker_id?: string
          id?: never
          opprettet?: string
          tekst?: string
          type?: string
        }
        Relationships: []
      }
      fremdrift: {
        Row: {
          aktivitet: string
          av: number
          beste: number
          bruker_id: string
          sist_ovd: string
          tema_id: string
        }
        Insert: {
          aktivitet: string
          av: number
          beste: number
          bruker_id?: string
          sist_ovd?: string
          tema_id: string
        }
        Update: {
          aktivitet?: string
          av?: number
          beste?: number
          bruker_id?: string
          sist_ovd?: string
          tema_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fremdrift_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      minne: {
        Row: {
          bruker_id: string
          forfaller: string
          nokkel: string
          sist_ovd: string
          steg: number
          type: string
        }
        Insert: {
          bruker_id?: string
          forfaller: string
          nokkel: string
          sist_ovd?: string
          steg: number
          type: string
        }
        Update: {
          bruker_id?: string
          forfaller?: string
          nokkel?: string
          sist_ovd?: string
          steg?: number
          type?: string
        }
        Relationships: []
      }
      miniprover: {
        Row: {
          minutter: number
          tema_id: string
        }
        Insert: {
          minutter: number
          tema_id: string
        }
        Update: {
          minutter?: number
          tema_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "miniprover_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: true
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      // Øv med egne notater (supabase/migrations/20261125120000_egne_notater.sql).
      // Innholdet skrives bare av serverfunksjonen «notater»; eleven kan lese,
      // gi nytt navn (navn) og slette.
      egne_temaer: {
        Row: {
          bruker_id: string
          endret: string
          fag: string | null
          feil: string | null
          fremdrift: Json
          id: string
          innhold: Json | null
          intro: string
          kilde: Json
          navn: string
          opprettet: string
          status: string
          tekst: string | null
        }
        Insert: { bruker_id: string; navn?: string; fag?: string | null; kilde?: Json }
        Update: { navn?: string }
        Relationships: []
      }
      palass: {
        Row: {
          id: string
          bruker_id: string
          tema_id: string
          kart: string
          plassering: Json
          laget: string
          fullfort: string | null
          steg: number
          forfaller: string | null
        }
        Insert: never
        Update: never
        Relationships: []
      }
      palass_scener: {
        Row: { palass_id: string; rom: number; plass: number; tekst: string; kilde: string; endret: string }
        Insert: never
        Update: never
        Relationships: []
      }
      eiendeler: {
        Row: { belonning_id: string | null; bruker_id: string; kjopt: string; ting: string }
        Insert: { belonning_id?: string | null; bruker_id: string; kjopt?: string; ting: string }
        Update: { belonning_id?: string | null; bruker_id?: string; kjopt?: string; ting?: string }
        Relationships: []
      }
      skoler: {
        Row: {
          aktiv: boolean
          fylke: string
          id: string
          kommune: string
          navn: string
          ungdomstrinn: boolean
          vgs: boolean
        }
        Insert: {
          aktiv?: boolean
          fylke?: string
          id: string
          kommune?: string
          navn: string
          ungdomstrinn?: boolean
          vgs?: boolean
        }
        Update: {
          aktiv?: boolean
          fylke?: string
          id?: string
          kommune?: string
          navn?: string
          ungdomstrinn?: boolean
          vgs?: boolean
        }
        Relationships: []
      }
      profiles: {
        Row: {
          abonnement: string
          abonnement_avsluttes: boolean
          abonnement_til: string | null
          gave_til: string | null
          id: string
          navn: string | null
          opprettet: string
          provetid_brukt: boolean
          provetid_til: string | null
          skole_id: string | null
          kallenavn: string | null
          skjul_fornavn: boolean
          trinn: string | null
          valgt_flamme: string | null
          valgt_konfetti: string | null
          valgte_merker: string[]
          valgt_tema: string | null
        }
        Insert: {
          abonnement?: string
          abonnement_avsluttes?: boolean
          abonnement_til?: string | null
          gave_til?: string | null
          id: string
          navn?: string | null
          opprettet?: string
          provetid_brukt?: boolean
          provetid_til?: string | null
          skole_id?: string | null
          kallenavn?: string | null
          skjul_fornavn?: boolean
          trinn?: string | null
          valgt_flamme?: string | null
          valgt_konfetti?: string | null
          valgte_merker?: string[]
          valgt_tema?: string | null
        }
        Update: {
          abonnement?: string
          abonnement_avsluttes?: boolean
          abonnement_til?: string | null
          gave_til?: string | null
          id?: string
          navn?: string | null
          opprettet?: string
          provetid_brukt?: boolean
          provetid_til?: string | null
          skole_id?: string | null
          kallenavn?: string | null
          skjul_fornavn?: boolean
          trinn?: string | null
          valgt_flamme?: string | null
          valgt_konfetti?: string | null
          valgte_merker?: string[]
          valgt_tema?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_skole_id_fkey"
            columns: ["skole_id"]
            isOneToOne: false
            referencedRelation: "skoler"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profiles_trinn_fkey"
            columns: ["trinn"]
            isOneToOne: false
            referencedRelation: "trinn"
            referencedColumns: ["id"]
          },
        ]
      }
      provetid: {
        Row: {
          abonnement_id: string
          avvist: boolean
          bruker_id: string
          epost_hash: string | null
          id: number
          kort_fingeravtrykk: string | null
          opprettet: string
        }
        Insert: {
          abonnement_id: string
          avvist?: boolean
          bruker_id: string
          epost_hash?: string | null
          id?: never
          kort_fingeravtrykk?: string | null
          opprettet?: string
        }
        Update: {
          abonnement_id?: string
          avvist?: boolean
          bruker_id?: string
          epost_hash?: string | null
          id?: never
          kort_fingeravtrykk?: string | null
          opprettet?: string
        }
        Relationships: []
      }
      quiz_sporsmal: {
        Row: {
          alternativer: string[]
          forklaring: string
          i_miniprove: boolean
          i_quiz: boolean
          kjerne: boolean
          kilde: string | null
          minne: string
          nokkel: string
          riktig: number
          sortering: number
          tekst: string
          tema_id: string
          type: string
        }
        Insert: {
          alternativer: string[]
          forklaring: string
          i_miniprove: boolean
          i_quiz: boolean
          kjerne?: boolean
          kilde?: string | null
          minne?: never
          nokkel: string
          riktig: number
          sortering: number
          tekst: string
          tema_id: string
          type: string
        }
        Update: {
          alternativer?: string[]
          forklaring?: string
          i_miniprove?: boolean
          i_quiz?: boolean
          kjerne?: boolean
          kilde?: string | null
          minne?: never
          nokkel?: string
          riktig?: number
          sortering?: number
          tekst?: string
          tema_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "quiz_sporsmal_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      rapporter: {
        Row: {
          bruker_id: string
          grunn: string
          id: number
          nokkel: string
          opprettet: string
          tema_id: string
          type: string
        }
        Insert: {
          bruker_id?: string
          grunn: string
          id?: never
          nokkel: string
          opprettet?: string
          tema_id: string
          type: string
        }
        Update: {
          bruker_id?: string
          grunn?: string
          id?: never
          nokkel?: string
          opprettet?: string
          tema_id?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "rapporter_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      skriveoppgaver: {
        Row: {
          fasit: string
          kjerne: boolean
          kilder: string[] | null
          kriterier: string[]
          nokkel: string
          sortering: number
          tekst: string
          tema_id: string
          vanskelighet: string
        }
        Insert: {
          fasit: string
          kjerne?: boolean
          kilder?: string[] | null
          kriterier?: string[]
          nokkel: string
          sortering: number
          tekst: string
          tema_id: string
          vanskelighet?: string
        }
        Update: {
          fasit?: string
          kjerne?: boolean
          kilder?: string[] | null
          kriterier?: string[]
          nokkel?: string
          sortering?: number
          tekst?: string
          tema_id?: string
          vanskelighet?: string
        }
        Relationships: [
          {
            foreignKeyName: "skriveoppgaver_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: false
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      tema_innhold: {
        Row: {
          begreper: Json
          formler: Json
          sammendrag: string
          tankekart: Json
          tema_id: string
        }
        Insert: {
          begreper?: Json
          formler?: Json
          sammendrag: string
          tankekart: Json
          tema_id: string
        }
        Update: {
          begreper?: Json
          formler?: Json
          sammendrag?: string
          tankekart?: Json
          tema_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tema_innhold_tema_id_fkey"
            columns: ["tema_id"]
            isOneToOne: true
            referencedRelation: "temaer"
            referencedColumns: ["id"]
          },
        ]
      }
      temaer: {
        Row: {
          antall_begreper: number
          antall_formler: number
          fag_id: string
          id: string
          intro: string
          kompetansemaal: number[]
          merknader: string[]
          navn: string
          oppdatert: string
          publisert: boolean
          slug: string
          sortering: number
          status: string
        }
        Insert: {
          antall_begreper?: number
          antall_formler?: number
          fag_id: string
          id: string
          intro: string
          kompetansemaal?: number[]
          merknader?: string[]
          navn: string
          oppdatert?: string
          publisert?: boolean
          slug: string
          sortering: number
          status?: string
        }
        Update: {
          antall_begreper?: number
          antall_formler?: number
          fag_id?: string
          id?: string
          intro?: string
          kompetansemaal?: number[]
          merknader?: string[]
          navn?: string
          oppdatert?: string
          publisert?: boolean
          slug?: string
          sortering?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "temaer_fag_id_fkey"
            columns: ["fag_id"]
            isOneToOne: false
            referencedRelation: "fag"
            referencedColumns: ["id"]
          },
        ]
      }
      trinn: {
        Row: {
          id: string
          navn: string
          skoleniva: string
          sortering: number
        }
        Insert: {
          id: string
          navn: string
          skoleniva: string
          sortering: number
        }
        Update: {
          id?: string
          navn?: string
          skoleniva?: string
          sortering?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      avslutt_formelmatch: {
        Args: { p_par: number; p_runde: string; p_straffer: number; p_tid_ms: number }
        Returns: { forrige_beste: number | null; poeng: number; rekordpoeng: number; teller: boolean; tid_ms: number }[]
      }
      belonninger_med_lager: {
        Args: never
        Returns: {
          beskrivelse: string
          gyldig_til: string | null
          id: string
          igjen: number | null
          innlost_av_meg: boolean
          lenke: string | null
          partner: string
          poengpris: number
          sperret: string | null
          tittel: string
          type: string
          verdi: string | null
          vilkar: string
        }[]
      }
      formelmatch_toppliste: {
        Args: { p_antall?: number; p_modus?: string; p_tema_id: string }
        Returns: { antall: number; er_meg: boolean; merker: string[]; navn: string; plass: number; skole: string | null; tid_ms: number }[]
      }
      los_inn: {
        Args: { p_belonning: string }
        Returns: { kode: string | null; lenke: string | null; partner: string; saldo: number }[]
      }
      min_poengstatus: {
        Args: never
        Returns: {
          denne_uka: number
          frosset_dag: string | null
          frys: number
          frys_maks: number
          i_dag: number
          rekorder_i_dag: number
          rekordtak: number
          saldo: number
          streak: number
          tak: number
        }[]
      }
      mine_merker: {
        Args: never
        Returns: { mal: number; merke: string; ny: boolean; tjent: string | null; verdi: number }[]
      }
      mine_kuponger: {
        Args: never
        Returns: {
          gyldig_til: string | null
          innlost: string
          kode: string
          lenke: string | null
          partner: string
          tittel: string
          vilkar: string
        }[]
      }
      mine_vennegaver: {
        Args: never
        Returns: { dager: number; epost: string; gyldig_til: string; id: string; laget: string; status: string }[]
      }
      min_vennegave: {
        Args: never
        Returns: { dager: number; fra: string | null; gyldig_til: string }[]
      }
      vennegave_los_inn: {
        Args: never
        Returns: { dager: number; til: string }[]
      }
      poengliste: {
        Args: { p_antall?: number; p_omrade?: string }
        Returns: { er_meg: boolean; merker: string[]; navn: string; plass: number; poeng: number; skole: string | null }[]
      }
      skoleliste: {
        Args: { p_antall?: number }
        Returns: {
          elever: number
          er_min: boolean
          kommune: string
          plass: number
          poeng: number
          skole: string
          skole_id: string
          snitt: number
        }[]
      }
      start_formelmatch: { Args: { p_modus?: string; p_standard?: boolean; p_tema_id: string }; Returns: string }
      start_escape: { Args: { p_tema_id: string; p_kart: string; p_med_tid?: boolean }; Returns: Json }
      velg_scene: {
        Args: { p_palass: string; p_rom: number; p_plass: number; p_tekst: string; p_kilde: string }
        Returns: undefined
      }
      svar_escape: {
        Args: { p_runde: string; p_rom: number; p_nr: number; p_forsok: number; p_valg: string }
        Returns: { riktig: boolean; tid_ms: number }[]
      }
      avslutt_escape: {
        Args: { p_runde: string; p_skriv?: number | null }
        Returns: {
          av: number
          bonus: number
          feilfri: boolean
          forrige_beste: number | null
          poeng: number
          riktige: number
          teller: boolean
          tid_ms: number
        }[]
      }
      escape_toppliste: {
        Args: { p_antall?: number; p_kart: string; p_tema_id: string }
        Returns: { antall: number; er_meg: boolean; merker: string[]; navn: string; plass: number; skole: string | null; tid_ms: number }[]
      }
      palass_i_dag: {
        Args: never
        Returns: {
          antall: number
          fag: string
          forfaller: string
          kart: string
          palass_id: string
          steg: number
          tema: string
          tema_id: string
        }[]
      }
      lagre_palassrute: {
        Args: { p_palass: string; p_svar: boolean[]; p_forfaller: string | null }
        Returns: { neste: string | null; nytt_steg: number }[]
      }
      ai_angre_melding: { Args: { p_bruker_id: string }; Returns: undefined }
      ai_angre_vurdering: { Args: { p_bruker_id: string }; Returns: undefined }
      ai_registrer_melding: {
        Args: {
          p_bruker_id: string
          p_dagsgrense: number
          p_global_grense: number
          p_minuttgrense: number
        }
        Returns: string
      }
      ai_registrer_vurdering: {
        Args: {
          p_bruker_id: string
          p_dagsgrense: number
          p_global_grense: number
        }
        Returns: string
      }
      har_tilgang: { Args: never; Returns: boolean }
      hent_begreper: { Args: { p_tema_id: string }; Returns: Json }
      hent_formler: { Args: { p_tema_id: string }; Returns: Json }
      hent_tankekart: { Args: { p_tema_id: string }; Returns: Json }
      husk_svar: { Args: { p_svar: Json }; Returns: undefined }
      lagre_eget_resultat: {
        Args: { p_id: string; p_aktivitet: string; p_resultat: number; p_av: number }
        Returns: undefined
      }
      lagre_resultat: {
        Args: {
          p_aktivitet: string
          p_av: number
          p_resultat: number
          p_tema_id: string
        }
        Returns: number
      }
      minne_i_dag: { Args: never; Returns: string }
      minne_intervall: { Args: { p_steg: number }; Returns: number }
      provetid_epostnokkel: { Args: { p_epost: string }; Returns: string }
      provetid_registrer: {
        Args: {
          p_abonnement: string
          p_bruker: string
          p_epost: string
          p_kort: string
        }
        Returns: boolean
      }
      provetid_tilgjengelig: {
        Args: { p_bruker: string; p_epost: string }
        Returns: boolean
      }
      repetisjon_i_dag: {
        Args: never
        Returns: { nokkel: string; type: string }[]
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
