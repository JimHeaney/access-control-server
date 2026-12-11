import ejs from "ejs"

export interface ReservationStatusInfo {
    status: "approved" | "denied" | "cancelled";
    firstName: string;
    equipmentName: string;
    /** epoch ms */
    start: number;
    end: number;
    /** optional message from staff */
    note?: string;
}

const templateSource: string = `
<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Roboto:300,400,500,700&display=swap" />
<style>
    body {
        font-family: 'Courier New', Courier, monospace;
        padding: 1%;
        text-align: center;
    }
    @media (prefers-color-scheme: dark) {
        body {
            background-color: black;
            color: white;
        }
    }
    .email-body{
        margin: 0px auto;
        width: 90%;
    }
</style>
<div class="email-body">
    <img src="https://d1msoab4sbdxmc.cloudfront.net/email-images/SHED_all_horizontal_black_orange_white_bg.png"
        alt="RIT SHED Logo" width="600px">
    <h2>Hi <%= firstName %>, your reservation for <%= equipmentName %> has been <%= status %>.</h2>
    <p><%= when %></p>
    <% if (note) { %>
    <p>Note from staff:</p>
    <blockquote style="white-space: pre-wrap;"><%= note %></blockquote>
    <% } %>
    <p>
        Questions? Email <a href="mailto:make@rit.edu">make@rit.edu</a>.
    </p>
</div>
`

const template = ejs.compile(templateSource, { async: false })

const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/New_York",
    weekday: "long",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
});

export function generateReservationStatusEmail(info: ReservationStatusInfo): { subject: string, text: string, html: string } {
    const when = `${formatter.format(info.start)} to ${formatter.format(info.end)}`;
    const note = info.note?.trim() ?? "";
    const html = template({ ...info, when, note });
    const text = [
        `Hi ${info.firstName}, your reservation for ${info.equipmentName} has been ${info.status}.`,
        when,
        note ? `\nNote from staff:\n${note}` : "",
        "\nQuestions? Email make@rit.edu."
    ].join("\n");
    return {
        subject: `RIT SHED: Reservation ${info.status[0].toUpperCase()}${info.status.slice(1)} - ${info.equipmentName}`,
        text,
        html
    };
}
