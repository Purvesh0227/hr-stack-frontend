import { useEffect, useState } from "react";
import { getUpcomingHolidays, isRequestCancelled } from "../../services/api";

function UpcomingHolidaysCard() {
    const [holidays, setHolidays] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const controller = new AbortController();

        getUpcomingHolidays(5, controller.signal)
            .then((res) => setHolidays(res.data || []))
            .catch((err) => {
                if (isRequestCancelled(err)) return;
                setHolidays([]);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, []);

    return (
        <div className="an-card">
            <div className="an-card-head">
                <div>
                    <h2>Upcoming Holidays</h2>
                    <p>Next 6 months</p>
                </div>
            </div>

            {loading ? (
                <div className="an-skel" style={{ height: 120 }} />
            ) : holidays.length === 0 ? (
                <p className="an-empty">No upcoming holidays.</p>
            ) : (
                <ul className="an-list">
                    {holidays.map((h) => (
                        <li key={h.id} className="an-item">
                            <div className="an-avatar an-av-0">
                                {h.holidayDate.slice(8, 10)}
                            </div>
                            <div className="an-item-info">
                                <p>{h.name}</p>
                                <span>{h.holidayDate}</span>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default UpcomingHolidaysCard;