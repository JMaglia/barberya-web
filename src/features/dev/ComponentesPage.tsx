import { ArrowRight, CalendarX, Home, Plus, Scissors, Settings, Users } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import {
  AppHeader,
  Avatar,
  Button,
  Caption,
  Card,
  Checkbox,
  Chip,
  EmptyState,
  ICON_PROPS,
  Label,
  Modal,
  SelectableCard,
  SelectableCardGroup,
  SelectableChip,
  SelectField,
  Spinner,
  Steps,
  Switch,
  TextField,
  useToast,
} from '../../components/ui'

type Tema = 'sistema' | 'oscuro' | 'claro'

const TOKENS = [
  'fondo',
  'superficie',
  'superficie-solida',
  'texto',
  'texto-suave',
  'apagado',
  'borde',
  'borde-fuerte',
  'neutro-bg',
  'oro',
  'sobre-oro',
  'oro-sel-bg',
  'disponible',
  'disponible-bg',
  'aviso',
  'aviso-bg',
  'control-vacio',
  'linea-pendiente',
]

const HORARIOS = ['10:00', '10:45', '11:30', '12:15', '15:00', '15:45']

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-4">
      <Label as="h2">{titulo}</Label>
      {children}
    </section>
  )
}

function aplicarTema(tema: Tema) {
  const html = document.documentElement
  if (tema === 'sistema') delete html.dataset.tema
  else html.dataset.tema = tema
}

/** Vitrina de componentes. Solo existe en desarrollo (/dev/componentes). */
export function ComponentesPage() {
  const { toast } = useToast()
  const [tema, setTema] = useState<Tema>(() => (document.documentElement.dataset.tema as Tema) ?? 'sistema')
  const [barbero, setBarbero] = useState<string | null>('ramon')
  const [horario, setHorario] = useState<string | null>('11:30')
  const [paso, setPaso] = useState(2)
  const [modal, setModal] = useState(false)
  const [cargando, setCargando] = useState(false)
  const [reservas, setReservas] = useState(true)
  const [servicio, setServicio] = useState(false)

  function cambiarTema(nuevo: Tema) {
    setTema(nuevo)
    aplicarTema(nuevo)
  }

  return (
    <div className="mx-auto max-w-[480px] space-y-10 px-5 py-8">
      <AppHeader
        title="Componentes"
        backTo="/"
        actions={
          <div role="group" aria-label="Tema" className="flex gap-1">
            {(['sistema', 'oscuro', 'claro'] as const).map((t) => (
              <SelectableChip key={t} selected={tema === t} onClick={() => cambiarTema(t)}>
                {t[0].toUpperCase() + t.slice(1)}
              </SelectableChip>
            ))}
          </div>
        }
      />

      <Seccion titulo="Tipografía">
        <p className="text-titulo-grande">Barbería Don Ramón</p>
        <p className="text-titulo">Elegí tu turno</p>
        <p className="font-bold">Corte + barba</p>
        <p className="text-texto-suave">Párrafo en texto suave, para descripciones largas.</p>
        <Caption>45 min · $8.000</Caption>
        <Label>Etiqueta en mayúsculas</Label>
      </Seccion>

      <Seccion titulo="Colores">
        <div className="grid grid-cols-3 gap-3">
          {TOKENS.map((t) => (
            <div key={t} className="space-y-1">
              <div
                className="h-12 rounded-swatch border border-borde"
                style={{ background: `var(--${t})` }}
              />
              <Caption className="truncate">{t}</Caption>
            </div>
          ))}
        </div>
      </Seccion>

      <Seccion titulo="Button">
        <div className="flex flex-col gap-3">
          <Button fullWidth iconRight={<ArrowRight {...ICON_PROPS} aria-hidden />}>
            Reservar turno
          </Button>
          <Button
            fullWidth
            loading={cargando}
            onClick={() => {
              setCargando(true)
              setTimeout(() => setCargando(false), 1500)
            }}
          >
            Confirmar (probá el loading)
          </Button>
          <Button fullWidth disabled>
            Deshabilitado
          </Button>
          <Button variant="secondary" fullWidth iconLeft={<Plus {...ICON_PROPS} aria-hidden />}>
            Agregar servicio
          </Button>
          <Button variant="secondary" fullWidth disabled>
            Secundario deshabilitado
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost">Cancelar</Button>
            <Button variant="ghost" loading>
              Guardando
            </Button>
          </div>
        </div>
      </Seccion>

      <Seccion titulo="TextField">
        <TextField label="Nombre" placeholder="Cómo te llamás" />
        <TextField
          label="Teléfono"
          hint="Te avisamos por WhatsApp"
          inputMode="tel"
          defaultValue="11 5555 5555"
        />
        <TextField label="Mail" type="email" defaultValue="ramon@" error="Ingresá un mail válido" />
        <TextField label="Comentario" multiline placeholder="¿Algo que tenga que saber el barbero?" />
        <TextField label="Deshabilitado" disabled defaultValue="No se puede editar" />
        <TextField label="Tu link" prefix="barberya.app/" defaultValue="barberia-lucas" />
        <TextField
          label="Link con error"
          prefix="barberya.app/"
          defaultValue="panel"
          error="Ese link no está disponible"
        />
      </Seccion>

      <Seccion titulo="SelectField">
        <SelectField label="Zona horaria" defaultValue="cordoba">
          <option value="buenos-aires">Buenos Aires (GMT-3)</option>
          <option value="cordoba">Córdoba (GMT-3)</option>
          <option value="mendoza">Mendoza (GMT-3)</option>
        </SelectField>
        <SelectField label="Con error" error="Elegí una opción" defaultValue="">
          <option value="">Elegí…</option>
        </SelectField>
      </Seccion>

      <Seccion titulo="Checkbox">
        <div className="flex flex-col">
          <Checkbox label="Mantener sesión iniciada" defaultChecked />
          <Checkbox label="Sin marcar" />
          <Checkbox label="Deshabilitado" disabled />
        </div>
      </Seccion>

      <Seccion titulo="Switch">
        <div className="flex flex-col">
          <Switch label="Tomar reservas online" checked={reservas} onCheckedChange={setReservas} />
          <Switch label="Apagado" checked={servicio} onCheckedChange={setServicio} />
          <Switch label="Deshabilitado" checked disabled onCheckedChange={() => {}} />
          <div className="flex items-center gap-3">
            <span className="flex-1 font-medium">Corte (texto oculto)</span>
            <Switch label="Ofrecer Corte" hideLabel checked={servicio} onCheckedChange={setServicio} />
          </div>
        </div>
      </Seccion>

      <Seccion titulo="Card">
        <Card>
          <p className="font-bold">Tarjeta</p>
          <Caption>Superficie, borde finito y radio 18px.</Caption>
        </Card>
        <Card interactive onClick={() => toast({ mensaje: 'Tocaste la tarjeta' })}>
          <p className="font-bold">Tarjeta interactiva</p>
          <Caption>Es un botón: probá con Tab y Enter.</Caption>
        </Card>
      </Seccion>

      <Seccion titulo="SelectableCard">
        <SelectableCardGroup label="Elegí barbero" value={barbero} onChange={setBarbero}>
          <SelectableCard
            value="ramon"
            title="Ramón"
            subtitle="Disponible hoy"
            avatar={<Avatar name="Ramón Gómez" ring={barbero === 'ramon'} />}
          />
          <SelectableCard
            value="lucas"
            title="Lucas"
            subtitle="Próximo turno: mañana 10:00"
            avatar={<Avatar name="Lucas Pérez" ring={barbero === 'lucas'} />}
          />
          <SelectableCard
            value="nico"
            title="Nico"
            subtitle="De vacaciones"
            avatar={<Avatar name="Nico Díaz" />}
            disabled
          />
        </SelectableCardGroup>
      </Seccion>

      <Seccion titulo="Chip">
        <div className="flex flex-wrap gap-2">
          <Chip variant="disponible">Disponible hoy</Chip>
          <Chip variant="aviso">Sin turnos</Chip>
          <Chip variant="oro">En curso</Chip>
          <Chip variant="neutro" icon={<Scissors size={14} strokeWidth={1.8} aria-hidden />}>
            Corte
          </Chip>
        </div>
        <div role="group" aria-label="Horarios" className="flex flex-wrap gap-2">
          {HORARIOS.map((h) => (
            <SelectableChip key={h} selected={horario === h} onClick={() => setHorario(h)}>
              {h}
            </SelectableChip>
          ))}
          <SelectableChip selected={false} disabled>
            16:30
          </SelectableChip>
        </div>
      </Seccion>

      <Seccion titulo="Avatar">
        <div className="flex items-center gap-4">
          <Avatar name="Ramón Gómez" size="sm" />
          <Avatar name="Lucas Pérez" />
          <Avatar name="Nico Díaz" size="lg" ring />
          <Avatar name="Barbería" size="lg" src="/pwa-192x192.png" />
        </div>
      </Seccion>

      <Seccion titulo="Steps">
        <Steps current={paso} total={4} />
        <div className="flex gap-2">
          <Button variant="secondary" disabled={paso === 1} onClick={() => setPaso((p) => p - 1)}>
            Anterior
          </Button>
          <Button variant="secondary" disabled={paso === 4} onClick={() => setPaso((p) => p + 1)}>
            Siguiente
          </Button>
        </div>
      </Seccion>

      <Seccion titulo="Modal">
        <Button variant="secondary" onClick={() => setModal(true)}>
          Abrir modal
        </Button>
        <Modal
          open={modal}
          onClose={() => setModal(false)}
          title="¿Cancelar el turno?"
          footer={
            <>
              <Button
                fullWidth
                onClick={() => {
                  setModal(false)
                  toast({ tipo: 'exito', mensaje: 'Turno cancelado' })
                }}
              >
                Sí, cancelar
              </Button>
              <Button variant="ghost" fullWidth onClick={() => setModal(false)}>
                Volver
              </Button>
            </>
          }
        >
          El jueves 12 a las 11:30 con Ramón. Si cancelás, el horario queda libre para otra persona.
        </Modal>
      </Seccion>

      <Seccion titulo="Toast">
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => toast({ tipo: 'exito', mensaje: 'Turno reservado' })}>
            Éxito
          </Button>
          <Button
            variant="secondary"
            onClick={() => toast({ tipo: 'error', mensaje: 'No pudimos guardar. Probá de nuevo.' })}
          >
            Error
          </Button>
          <Button variant="secondary" onClick={() => toast({ mensaje: 'Te mandamos un mail' })}>
            Info
          </Button>
        </div>
      </Seccion>

      <Seccion titulo="Spinner">
        <div className="flex items-center gap-4 text-apagado">
          <Spinner />
          <Spinner size={28} />
        </div>
      </Seccion>

      <Seccion titulo="EmptyState">
        <Card>
          <EmptyState
            icon={<CalendarX {...ICON_PROPS} aria-hidden />}
            title="Todavía no tenés turnos"
            text="Cuando reserves, los vas a ver acá."
            action={<Button variant="secondary">Buscar barbería</Button>}
          />
        </Card>
      </Seccion>

      <Seccion titulo="AppShell y BottomNav">
        <Caption>
          AppShell arma la columna de 480px con márgenes seguros; recibe header (AppHeader) y bottomNav
          (BottomNav con BottomNavItem). Ejemplo de pestañas:
        </Caption>
        <Card padding="none">
          <ul className="flex justify-around py-2 text-[11px] font-semibold">
            {[
              { icono: Home, texto: 'Inicio', activo: true },
              { icono: Users, texto: 'Clientes' },
              { icono: Settings, texto: 'Ajustes' },
            ].map(({ icono: Icono, texto, activo }) => (
              <li
                key={texto}
                className={
                  activo
                    ? 'flex flex-col items-center gap-1 text-texto'
                    : 'flex flex-col items-center gap-1 text-apagado'
                }
              >
                <Icono {...ICON_PROPS} aria-hidden />
                {texto}
              </li>
            ))}
          </ul>
        </Card>
      </Seccion>
    </div>
  )
}
