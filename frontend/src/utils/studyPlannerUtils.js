import { addDays, differenceInCalendarDays } from 'date-fns'

export const generateStudyPlan = (subjects, planDays) => {
    const today = new Date()
    const plan = []

    const subjectQueues = subjects
        .map((subject) => ({
            subjectId: subject.id,
            subjectName: subject.name,
            examDate: subject.examDate,
            queue: subject.chapters.flatMap((chapter) =>
                chapter.topics
                    .filter((topic) => !topic.completed)
                    .map((topic) => ({
                        topicId: topic.id,
                        topicTitle: topic.title,
                        chapterTitle: chapter.title,
                    }))
            ),
        }))
        .filter((subject) => subject.queue.length > 0)
        .sort((a, b) => new Date(a.examDate) - new Date(b.examDate))

    // Clone queues to avoid mutation if called multiple times (though map creates new arrays, deep objects refer to original if not careful, but here we construct new objects)

    for (let dayIndex = 0; dayIndex < planDays; dayIndex++) {
        const date = addDays(today, dayIndex)
        const dayEntries = []

        subjectQueues.forEach((subject) => {
            const daysLeft = Math.max(1, differenceInCalendarDays(new Date(subject.examDate), date) + 1)
            const quota = Math.ceil(subject.queue.length / daysLeft)

            for (let i = 0; i < quota; i++) {
                const nextTopic = subject.queue.shift()
                if (nextTopic) {
                    dayEntries.push({
                        ...nextTopic,
                        subjectName: subject.subjectName,
                        examDate: subject.examDate
                    })
                }
            }
        })

        if (dayEntries.length > 0) {
            plan.push({
                date,
                items: dayEntries,
            })
        }
    }

    return plan
}
