import { OrderStatusEvent } from '../types';
import { formatDate, timeFromNow } from '../utils/date';

interface TimelineProps {
  events: OrderStatusEvent[];
}

export function Timeline({ events }: TimelineProps) {
  return (
    <div className="timeline">
      {[...events]
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .map((event) => (
          <div key={event.id} className="timeline-item">
            <div className="timeline-marker" aria-hidden />
            <div className="timeline-content">
              <h4>{event.message || event.status}</h4>
              <time dateTime={event.timestamp}>
                {formatDate(event.timestamp)} <span style={{ marginLeft: '0.35rem' }}>{timeFromNow(event.timestamp)}</span>
              </time>
              {event.actor && <p>By {event.actor}</p>}
            </div>
          </div>
        ))}
    </div>
  );
}
