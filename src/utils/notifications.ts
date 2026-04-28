export async function notifyVolunteer(volunteer: any, task: any) {
  try {
    const response = await fetch('/api/notify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: volunteer.email || 'volunteer@example.com',
        subject: `New Impact Assignment: ${task.title}`,
        html: `
          <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #f0f0f0; border-radius: 12px;">
            <h2 style="color: #1a6b4a;">New Task Assigned</h2>
            <p>Hi ${volunteer.name},</p>
            <p>You have been matched to a high-priority community need:</p>
            <div style="background: #f9fafb; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="margin: 0; font-weight: bold;">${task.title}</p>
              <p style="margin: 5px 0; font-size: 14px; color: #666;">Area: ${task.area} · Priority: ${task.priority}</p>
            </div>
            <p>Please log in to the dashboard to confirm your availability and view coordinates.</p>
            <a href="${window.location.origin}" style="display: inline-block; background: #1a6b4a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; font-weight: bold; margin-top: 10px;">View Assignment</a>
          </div>
        `,
      }),
    });

    if (!response.ok) {
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const errorData = await response.json();
        console.warn('Notification API returned error:', errorData);
      } else {
        const text = await response.text();
        console.warn(`Notification API returned non-JSON error (${response.status} ${response.statusText}):`, text.substring(0, 200));
      }
    } else {
      console.log(`Notification request sent for ${volunteer.name}`);
    }
  } catch (error) {
    console.error('Failed to communicate with notification service:', error);
  }
}
