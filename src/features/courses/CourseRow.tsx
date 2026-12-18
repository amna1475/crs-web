type Props = {
  code: string;
  title: string;
  enrolled: number;
  capacity: number;
  onRegister: (code: string) => void;
  busy?: boolean;
};

export default function CourseRow({ code, title, enrolled, capacity, onRegister, busy = false }: Props) {
  const seatsLeft = Math.max(0, capacity - enrolled);
  const full = seatsLeft === 0;
  const low = !full && seatsLeft <= Math.ceil(capacity * 0.2);
  const pct = capacity > 0 ? Math.min(100, Math.round((enrolled / capacity) * 100)) : 100;

  return (
    <tr>
      <td className="code">{code}</td>
      <td>{title}</td>
      <td>
        <span>{seatsLeft} seats left</span>{' '}
        {full ? (
          <span className="badge badge--full">Full</span>
        ) : low ? (
          <span className="badge badge--low">Filling up</span>
        ) : (
          <span className="badge badge--open">Open</span>
        )}
        <div className={`meter${full ? ' meter--full' : ''}`} aria-hidden="true">
          <span style={{ width: `${pct}%` }} />
        </div>
      </td>
      <td>
        <button type="button" disabled={full || busy} onClick={() => onRegister(code)}>
          Register
        </button>
      </td>
    </tr>
  );
}
