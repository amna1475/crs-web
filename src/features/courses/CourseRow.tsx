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

  return (
    <tr>
      <td>{code}</td>
      <td>{title}</td>
      <td>{seatsLeft} seats left</td>
      <td>
        <button type="button" disabled={full || busy} onClick={() => onRegister(code)}>
          Register
        </button>
      </td>
    </tr>
  );
}
